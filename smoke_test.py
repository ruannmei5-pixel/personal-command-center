import tempfile
from pathlib import Path
from subprocess import run
from importlib.util import spec_from_file_location, module_from_spec
HERE=Path(__file__).parent
spec=spec_from_file_location('phase549_install', HERE/'install.py')
mod=module_from_spec(spec);spec.loader.exec_module(mod)
prior=Path('/mnt/data/ccfs-phase5-4-8-safe')
insights=Path('/mnt/data/ccfs-ai-focus-repair-547d/payload/src/features/ai/components/TaskInsightsPanel.jsx').read_text(encoding='utf-8')
spec548=spec_from_file_location('phase548_install',prior/'install.py');m548=module_from_spec(spec548);spec548.loader.exec_module(m548)
source=m548.patch(insights)
assert '<ProductivityDashboard tasks={tasks} ready={ready} />' in source
changed=mod.patch(source)
assert changed.count('<WeeklyReviewPanel ')==1
assert changed.count('import WeeklyReviewPanel')==1
assert mod.patch(changed)==changed
assert mod.patch(source.replace('\n','\r\n')).count('\r\n')>0
for damaged in [source.replace('        <ProductivityDashboard tasks={tasks} ready={ready} />',''),source.replace('import ProductivityDashboard','import Different')]:
    try: mod.patch(damaged)
    except ValueError: pass
    else: raise AssertionError('Must reject incompatible Task Insights')
with tempfile.TemporaryDirectory() as d:
    project=Path(d)/'ccfs'
    for name in ['package.json','src/features/ai/productivityDashboard.mjs','src/features/ai/components/ProductivityDashboard.jsx','src/features/ai/AIAssistantUnifiedPage.jsx','src/app/AppShell.jsx']:
        f=project/name; f.parent.mkdir(parents=True,exist_ok=True); f.write_text('fixture',encoding='utf-8')
    target=project/mod.TARGET;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(source,encoding='utf-8')
    cmd=['python',str(HERE/'install.py'),str(project)]
    x=run(cmd+['--check'],capture_output=True,text=True)
    assert x.returncode==0,x.stderr
    assert target.read_text(encoding='utf-8')==source
    x=run(cmd,capture_output=True,text=True)
    assert x.returncode==0,x.stderr
    assert target.read_text(encoding='utf-8')==changed
    assert list((project/'.ccfs-backups').rglob('TaskInsightsPanel.jsx'))
    x=run(cmd,capture_output=True,text=True)
    assert x.returncode==0 and 'Already installed' in x.stdout,x.stdout+x.stderr
    (project/'src/features/ai/weekly-review.css').write_text('edited',encoding='utf-8')
    x=run(cmd+['--check'],capture_output=True,text=True)
    assert x.returncode!=0 and 'INSTALL BLOCKED' in x.stderr
print('SMOKE TESTS PASS')
