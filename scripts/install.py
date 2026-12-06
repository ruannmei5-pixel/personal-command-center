#!/usr/bin/env python3
"""Conservative/idempotent Phase 3.1 installer for the existing CCFS React app."""
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parent.parent


def patch(path, old, new):
    text = path.read_text(encoding='utf-8')
    if new in text:
        print('Already patched:', path)
        return
    if text.count(old) != 1:
        raise RuntimeError(f'Cannot safely locate insertion point in {path}. No files were changed.')
    backup = path.with_suffix(path.suffix + '.pre-phase31.bak')
    if not backup.exists():
        shutil.copy2(path, backup)
    path.write_text(text.replace(old, new, 1), encoding='utf-8')
    print('Patched:', path)


def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
    project = Path(sys.argv[1]).expanduser().resolve()
    route = project / 'src/app/routes.js'
    navigation = project / 'src/app/navigation.js'
    shell = project / 'src/app/AppShell.jsx'
    target = project / 'src/features/engineering'
    for path in (route, navigation, shell):
        if not path.is_file():
            raise SystemExit(f'Expected CCFS source missing: {path}')
    if not (project / 'package.json').is_file():
        raise SystemExit('Choose the root CCFS project containing package.json')

    # Preflight first: avoid partial file modification on incompatible versions.
    changes = [
        (route, '  { id: "Quick Tools", path: "/quick-tools", group: "workspace", needsData: false },',
         '  { id: "Network Toolkit", path: "/network-toolkit", group: "workspace", needsData: false },\n  { id: "Quick Tools", path: "/quick-tools", group: "workspace", needsData: false },'),
        (navigation, '  LayoutDashboard,', '  Network as NetworkIcon,\n  LayoutDashboard,'),
        (navigation, '  "Quick Tools": Wrench,', '  "Network Toolkit": NetworkIcon,\n  "Quick Tools": Wrench,'),
        (shell, 'const QuickToolsPage = lazy(() => import("../QuickTools.jsx"));',
         'const NetworkToolkitPage = lazy(() => import("../features/engineering/NetworkToolkitPage.jsx"));\nconst QuickToolsPage = lazy(() => import("../QuickTools.jsx"));'),
        (shell, '      case "Quick Tools":', '      case "Network Toolkit":\n        return <NetworkToolkitPage />;\n      case "Quick Tools":'),
    ]
    for path, old, new in changes:
        text = path.read_text(encoding='utf-8')
        if new not in text and text.count(old) != 1:
            raise SystemExit(f'Installer stopped before writing: insertion point not found or ambiguous in {path}.')
    if target.exists():
        # Do not overwrite any locally edited feature code on repeat runs.
        if not (target / 'NetworkToolkitPage.jsx').is_file():
            raise SystemExit(f'Target folder exists without this feature: {target}')
    target.mkdir(parents=True, exist_ok=True)
    source = ROOT / 'src/features/engineering'
    for src in source.rglob('*'):
        if src.is_file():
            dst = target / src.relative_to(source)
            dst.parent.mkdir(parents=True, exist_ok=True)
            if dst.exists():
                if dst.read_bytes() == src.read_bytes():
                    continue
                back = dst.with_suffix(dst.suffix + '.pre-phase31.bak')
                if not back.exists():
                    shutil.copy2(dst, back)
            shutil.copy2(src, dst)
            print('Installed:', dst)
    for change in changes:
        patch(*change)
    print('Phase 3.1 installed. Run npm test, npm run lint, npm run build and npm run dev.')

if __name__ == '__main__':
    main()
