import tempfile
from pathlib import Path
from subprocess import run
from shutil import copy2
from install import patch, plan, TARGET
BASE=Path('/mnt/data/ccfs-ai-focus-repair-547d/payload')
SRC=(BASE/TARGET).read_text(encoding='utf-8')
assert 'ProductivityDashboard' not in SRC
patched=patch(SRC)
assert patched.count('import ProductivityDashboard') == 1
assert patched.count('<ProductivityDashboard ') == 1
assert patch(patched)==patched
assert patch(SRC.replace('\n','\r\n')).count('\r\n')>0
try:
    patch(SRC.replace('        <p>Prioritas aktif:', '        <p>Different text'))
except ValueError: pass
else: raise AssertionError('missing anchors should reject')
with tempfile.TemporaryDirectory() as temp:
    project=Path(temp)/'ccfs'
    (project/TARGET).parent.mkdir(parents=True)
    (project/TARGET).write_text(SRC,encoding='utf-8')
    for path in ['src/features/ai/taskInsights.mjs','src/app/AppShell.jsx','src/features/ai/AIAssistantUnifiedPage.jsx']:
        p=project/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('fixture',encoding='utf-8')
    (project/'package.json').write_text('{"name":"ccfs-test"}')
    cmd=['python',str(Path(__file__).parent/'install.py'),str(project)]
    a=run(cmd+['--check'],capture_output=True,text=True)
    assert a.returncode==0,a.stderr
    assert 'CHECK OK' in a.stdout
    assert (project/TARGET).read_text()==SRC
    b=run(cmd,capture_output=True,text=True)
    assert b.returncode==0,b.stderr
    assert (project/TARGET).read_text()==patched
    c=run(cmd,capture_output=True,text=True)
    assert c.returncode==0,c.stderr
    assert 'Already installed' in c.stdout
    assert list((project/'.ccfs-backups').rglob('TaskInsightsPanel.jsx'))
    js_file=project/'src/features/ai/components/ProductivityDashboard.jsx'
    js_file.write_text('// modification')
    d=run(cmd+['--check'],capture_output=True,text=True)
    assert d.returncode!=0 and 'INSTALL BLOCKED' in d.stderr
print('SMOKE TESTS PASSED')
