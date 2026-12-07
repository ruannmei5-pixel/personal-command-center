import importlib.util
import tempfile
from pathlib import Path

sp=importlib.util.spec_from_file_location('ccfs_release_installer',Path(__file__).parent/'install.py')
mod=importlib.util.module_from_spec(sp);sp.loader.exec_module(mod)

def fixture(root,crlf=False):
 contents={
  'index.html':'<html><head><link rel="icon" type="image/svg+xml" href="/favicon.svg" /></head><body><div id="root"></div></body></html>\n',
  'src/main.jsx':'import "./styles/feedback.css";\nconst migration = runMigrations();\n',
  'vite.config.js':'import react from "@vitejs/plugin-react";\nexport default defineConfig({plugins: [react()],});\n',
  'src/app/AppShell.jsx':'import AutomationCenterPage from "../features/automation/AutomationCenterPage.jsx"; // CCFS_PHASE_5_6_1_AUTOMATION_OVERVIEW\nconst QuickToolsPage = lazy(() => import("../QuickTools.jsx"));\nexport default function AppShell(){ return <div className="main-area"><AutomationCenterPage /></div> }\n',
  'src/components/feedback/LoadingState.jsx':'export default function Loading(){return <div><span className="spinner" aria-hidden="true" /></div>}\n',
  'src/components/feedback/ErrorBoundary.jsx':'''export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() { return null; }
}
''',
  'backend/.env.example':'DATABASE_URL=postgresql://ccfs_runtime:FAKE_SECRET_DO_NOT_USE@127.0.0.1:5432/ccfs\n',
  'README.md':'# CCFS\n','.gitignore':'.env\n'
 }
 for path,text in contents.items():
  p=root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((text.replace('\n','\r\n') if crlf else text).encode())

with tempfile.TemporaryDirectory() as td:
 root=Path(td);fixture(root)
 before={p:(root/p).read_bytes() for p in mod.MODIFY}
 mod.run(root,True)
 assert all((root/p).read_bytes()==b for p,b in before.items())
 mod.run(root,False)
 after={p:(root/p).read_bytes() for p in mod.MODIFY}
 assert 'FAKE_SECRET_DO_NOT_USE' not in (root/'backend/.env.example').read_text()
 assert (root/'src/pwa/skipLink.js').is_file()
 assert 'activeKey' in (root/'src/components/feedback/ErrorBoundary.jsx').read_text()
 assert 'ccfs-lazy-automation-v6' in (root/'src/app/AppShell.jsx').read_text()
 mod.run(root,False)
 assert all((root/p).read_bytes()==b for p,b in after.items())
 assert len(list((root/'.ccfs-backups').iterdir()))==1
 print('PASS idempotence and backup')
with tempfile.TemporaryDirectory() as td:
 root=Path(td);fixture(root,crlf=True);mod.run(root,True);mod.run(root,False)
 assert b'\r\n' in (root/'src/app/AppShell.jsx').read_bytes()
 print('PASS CRLF')
with tempfile.TemporaryDirectory() as td:
 root=Path(td);fixture(root)
 p=root/'src/pwa/swBuild.mjs';p.parent.mkdir(parents=True,exist_ok=True);p.write_text('different local file')
 try:mod.run(root,True);raise AssertionError('must block')
 except mod.Blocked:pass
 print('PASS conflict protection')

with tempfile.TemporaryDirectory() as td:
 root=Path(td);fixture(root)
 existing=root/'docs/ARCHITECTURE.md';existing.parent.mkdir(parents=True,exist_ok=True)
 existing.write_text('# Existing project architecture\nDO NOT OVERWRITE\n',encoding='utf-8')
 existing2=root/'docs/FEATURES.md';existing2.write_text('Existing features doc\n',encoding='utf-8')
 mod.run(root,True)
 mod.run(root,False)
 assert existing.read_text(encoding='utf-8')=='# Existing project architecture\nDO NOT OVERWRITE\n'
 assert existing2.read_text(encoding='utf-8')=='Existing features doc\n'
 assert (root/'docs/phase6/ARCHITECTURE.md').is_file()
 assert (root/'docs/phase6/FEATURES.md').is_file()
 assert 'docs/phase6/ARCHITECTURE.md' in (root/'README.md').read_text()
 print('PASS existing docs preserved and Phase 6 docs isolated')
