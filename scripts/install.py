from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent.parent
FILES = [
    'src/features/dashboard/WidgetManager.jsx',
    'src/features/dashboard/widget-manager.css',
]

def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: py scripts/install.py "PATH_TO_CCFS_PROJECT"')
    target = Path(sys.argv[1]).expanduser().resolve()
    if not (target / 'src/features/dashboard/widgetModel.js').exists():
        raise SystemExit('Phase 2.6 is not installed. Please install it first.')
    for rel in FILES:
        destination = target / rel
        if not destination.exists():
            raise SystemExit(f'Missing required file: {destination}')
    for rel in FILES:
        destination = target / rel
        source = ROOT / rel
        content = source.read_bytes()
        if destination.read_bytes() == content:
            print('Already patched:', rel)
            continue
        backup = destination.with_name(destination.name + '.before-widget-fix.bak')
        if not backup.exists():
            shutil.copy2(destination, backup)
        destination.write_bytes(content)
        print('Patched:', rel)
    print('Fix installed. Refresh the browser, then test widgets.')

if __name__ == '__main__':
    main()
