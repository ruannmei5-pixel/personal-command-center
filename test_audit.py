import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest import mock

FILE = Path(__file__).with_name('audit.py')
spec = importlib.util.spec_from_file_location('audit', FILE)
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)

class AuditTest(unittest.TestCase):
    def test_empty_project_detected(self):
        with tempfile.TemporaryDirectory() as temp:
            results = audit.marker_checks(Path(temp))
            self.assertTrue(any(x['status']=='FAIL' for x in results))
    def test_good_markers(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            for p in audit.REQUIRED.values():
                f=root/p; f.parent.mkdir(parents=True,exist_ok=True);f.write_text('',encoding='utf8')
            self.assertEqual(sum(x['status']=='FAIL' for x in audit.marker_checks(root)),0)
    def test_check_only_does_not_write(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            before=list(root.rglob('*'))
            audit.marker_checks(root)
            audit.tracked_secret_names(root)
            self.assertEqual(before,list(root.rglob('*')))
    def test_env_scan_checks_tracked_only(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);(root/'.env').write_text('SECRET=abc')
            self.assertEqual(audit.tracked_secret_names(root)['status'],'INFO')
    def test_no_running_commands_during_preflight(self):
        with tempfile.TemporaryDirectory() as temp:
            with mock.patch.object(audit, 'commands', side_effect=AssertionError('must not call')):
                audit.marker_checks(Path(temp))

if __name__=='__main__':unittest.main()
