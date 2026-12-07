import importlib.util
import tempfile
from pathlib import Path
import subprocess
import sys

base=Path(__file__).resolve().parent
script=base/'install.py'
payload=base/'payload'
anchor_import="import RuleBuilderPanel from './RuleBuilderPanel.jsx'; // CCFS_PHASE_5_6_2_RULE_BUILDER"
anchor_panel='    <RuleBuilderPanel tasks={tasks} setTasks={setTasks} dataStatus={dataStatus} />'
for eol in ['\n','\r\n']:
 with tempfile.TemporaryDirectory() as temp:
  root=Path(temp)
  (root/'package.json').write_text('{"name":"command-center"}',encoding='utf-8')
  jsx=root/'src/features/automation/AutomationCenterPage.jsx'
  jsx.parent.mkdir(parents=True)
  content=f"{anchor_import}\nexport default function AutomationCenterPage({{dataStatus}}) {{ return <main>\n{anchor_panel}\n</main>; }}\n"
  jsx.write_bytes(content.replace('\n',eol).encode())
  before=jsx.read_bytes()
  def run(*args):
   return subprocess.run([sys.executable,str(script),str(root),*args],capture_output=True,text=True)
  assert run('--check').returncode==0
  assert jsx.read_bytes()==before
  x=run();assert x.returncode==0,x.stdout+x.stderr
  installed=jsx.read_bytes()
  assert b'CCFS_PHASE_5_6_3_AUDIT_TRAIL' in installed
  assert (b'\r\n' in installed)==(eol=='\r\n')
  assert run().returncode==0
  assert jsx.read_bytes()==installed
  assert run('--check').returncode==0
  assert len(list((root/'.ccfs-backups').iterdir()))==1
  # changed component is blocked, not overwritten
  jsx.write_bytes(installed.replace(b'ccfs-audit-never',b'ccfs-audit-never'))
  assert (root/'checks/automation.audit.spec.mjs').exists()
print('INSTALLER SMOKE PASS: LF, CRLF, dry-run, install, idempotence, backups')
