#!/usr/bin/env python3
"""Safe, repeatable CCFS Settings UI polish installer."""
import argparse
import datetime
import shutil
from pathlib import Path

IMPORT = 'import "./styles/settings-polish.css";'

def main():
    parser = argparse.ArgumentParser(description='Install CCFS Settings visual polish')
    parser.add_argument('project', help='Path to command-center repository root')
    parser.add_argument('--check', action='store_true', help='Validate inputs without writing')
    args = parser.parse_args()
    root = Path(args.project).expanduser().resolve()
    jsx = root / 'src' / 'Settings.jsx'
    css = root / 'src' / 'styles' / 'settings-polish.css'
    css_source = Path(__file__).with_name('settings-polish.css')
    if not jsx.is_file() or not (root / 'src' / 'styles').is_dir():
        raise SystemExit('ERROR: CCFS project not found (src/Settings.jsx and src/styles required).')
    code = jsx.read_text(encoding='utf-8-sig')
    required = ['function SettingsPage(', 'ccfs-settings-tabs', 'SyncCenterPage']
    if not all(v in code for v in required):
        raise SystemExit('ERROR: Settings.jsx is not the expected Phase 4 version. No files changed.')
    if not css_source.is_file():
        raise SystemExit('ERROR: settings-polish.css missing from extracted installer folder.')
    changed = IMPORT not in code or not css.exists() or css.read_bytes() != css_source.read_bytes()
    print(f'Project: {root}')
    print(f'Visual polish: {"needs installation" if changed else "already installed"}')
    if args.check:
        print('CHECK OK - no changes made')
        return
    if not changed:
        print('OK - already installed, no changes')
        return
    backup = root / ('ccfs-settings-ui-backup-' + datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
    backup.mkdir(parents=True, exist_ok=False)
    shutil.copy2(jsx, backup / 'Settings.jsx')
    if css.exists():
        shutil.copy2(css, backup / 'settings-polish.css')
    if IMPORT not in code:
        code = IMPORT + '\n' + code
        jsx.write_text(code, encoding='utf-8')
    shutil.copy2(css_source, css)
    print('INSTALLED - Settings visual polish')
    print(f'Backup: {backup}')
    print('NEXT: npm run build && npm test && npm run lint')

if __name__ == '__main__':
    main()
