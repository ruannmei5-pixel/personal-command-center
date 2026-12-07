import importlib.util
from pathlib import Path
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO

INSTALLER = Path(__file__).resolve().parents[1] / 'install.py'
spec = importlib.util.spec_from_file_location('ccfs64', INSTALLER)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

class InstallerTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.root=Path(self.temp.name)
        (self.root/'src/app').mkdir(parents=True)
        (self.root/'src/components/layout').mkdir(parents=True)
        (self.root/'package.json').write_text('{"name":"command-center"}')
        (self.root/'src/app/AppShell.jsx').write_text('export default function AppShell() {}')
        (self.root/'src/main.jsx').write_text('import "./styles/base.css";\n')
        (self.root/'src/components/layout/Sidebar.jsx').write_text("import { useState } from 'react';\nfunction Sidebar(){\n  const close=()=>setOpen(false);\n}\n")
    def tearDown(self):self.temp.cleanup()
    def test_check_install_idempotency_rollback(self):
        old_main=(self.root/'src/main.jsx').read_bytes()
        old_side=(self.root/'src/components/layout/Sidebar.jsx').read_bytes()
        with redirect_stdout(StringIO()):
            mod.install(self.root,True)
        self.assertEqual(old_main,(self.root/'src/main.jsx').read_bytes())
        with redirect_stdout(StringIO()):mod.install(self.root,False)
        self.assertTrue((self.root/'src/styles/phase6-4-responsive.css').is_file())
        backups=list((self.root/'.ccfs-backups').iterdir())
        self.assertEqual(1,len(backups))
        with redirect_stdout(StringIO()):mod.install(self.root,False)
        self.assertEqual(1,len(list((self.root/'.ccfs-backups').iterdir())))
        with redirect_stdout(StringIO()):mod.rollback(self.root,backups[0])
        self.assertEqual(old_main,(self.root/'src/main.jsx').read_bytes())
        self.assertEqual(old_side,(self.root/'src/components/layout/Sidebar.jsx').read_bytes())
        self.assertFalse((self.root/'src/styles/phase6-4-responsive.css').exists())
    def test_fail_closed_on_unexpected_source(self):
        (self.root/'src/main.jsx').write_text('no anchor')
        with self.assertRaises(mod.Blocked):mod.install(self.root,False)
        self.assertFalse((self.root/'.ccfs-backups').exists())
    def test_rollback_refuses_user_edits(self):
        with redirect_stdout(StringIO()):mod.install(self.root,False)
        backup=next((self.root/'.ccfs-backups').iterdir())
        (self.root/'src/main.jsx').write_text('local change')
        with self.assertRaises(mod.Blocked):mod.rollback(self.root,backup)

if __name__=='__main__':unittest.main()
