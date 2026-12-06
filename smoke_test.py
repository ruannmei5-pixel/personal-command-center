"""No network; run smoke tests against synthetic project shapes."""
import importlib.util
from pathlib import Path
import tempfile
import shutil

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('installer', HERE/'install.py')
i = importlib.util.module_from_spec(spec); spec.loader.exec_module(i)

CASES = [
'''import AiMessageRenderer from './components/AiMessageRenderer.jsx';
const BASE = '/api/sync/ai';
function Page(){return <main><aside className="panel ccfs-ai-side"><div className="ccfs-ai-privacy">Stuff</div></aside></main>};
''',
'''import AiMessageRenderer from './components/AiMessageRenderer.jsx';
const BASE = '/api/sync/ai';
export default function Page(){return <main><aside className="panel ccfs-ai-side">
<div className="status">Hello</div>
<div className="ccfs-ai-privacy">
Stuff</div>
</aside></main>};
''',
]

def case(source, title):
 with tempfile.TemporaryDirectory(prefix='ccfs-551-smoke-') as name:
  project=Path(name)
  (project/'package.json').write_text('{"type":"module"}')
  page=project/i.TARGET; page.parent.mkdir(parents=True)
  page.write_bytes(source.encode('utf-8'))
  before=page.read_bytes()
  i.install(project,True)
  assert page.read_bytes()==before
  i.install(project,False)
  patched=page.read_text()
  assert '<AiHealthMonitor />' in patched and "import AiHealthMonitor from" in patched
  assert patched.count('<AiHealthMonitor />')==1
  i.install(project,True)
  i.install(project,False)
  assert page.read_text()==patched
  assert (project/'checks/ai.health-monitor.spec.mjs').is_file()
  backups=list((project/'.ccfs-backups').iterdir());assert len(backups)==1
  assert (backups[0]/i.TARGET).read_bytes()==before
  print('PASS:',title)

for idx,s in enumerate(CASES,1):
 case(s,f'JSX shape {idx}')
 case(s.replace('\n','\r\n'),f'JSX CRLF {idx}')

with tempfile.TemporaryDirectory() as name:
 p=Path(name);(p/'package.json').write_text('{}');page=p/i.TARGET;page.parent.mkdir(parents=True)
 page.write_text(CASES[0].replace('ccfs-ai-privacy','unknown-privacy'))
 try:i.install(p,True)
 except i.Blocked: print('PASS: unknown JSX rejected')
 else:raise AssertionError('should reject unknown JSX')

with tempfile.TemporaryDirectory() as name:
 p=Path(name);(p/'package.json').write_text('{}');page=p/i.TARGET;page.parent.mkdir(parents=True)
 page.write_text(CASES[0].replace('import AiMessageRenderer',"import AiHealthMonitor from './components/AiHealthMonitor.jsx';\nimport AiMessageRenderer"))
 try:i.install(p,True)
 except i.Blocked: print('PASS: half-installed rejected')
 else:raise AssertionError('should reject partial installation')

with tempfile.TemporaryDirectory() as name:
 p=Path(name);(p/'package.json').write_text('{}');page=p/i.TARGET;page.parent.mkdir(parents=True);page.write_text(CASES[0]);f=p/i.NEW_FILES[0];f.parent.mkdir(parents=True,exist_ok=True);f.write_text('CUSTOM')
 try:i.install(p,True)
 except i.Blocked: print('PASS: collision rejected')
 else:raise AssertionError('should reject conflicting existing file')

print('Smoke tests passed')
