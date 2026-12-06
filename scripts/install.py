#!/usr/bin/env python3
"""CCFS Phase 3.3 installer. Keeps existing files and makes .pre-phase33.bak backups.

Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"
"""
from __future__ import annotations
import re
import shutil
import sys
from pathlib import Path

PACKAGE = Path(__file__).resolve().parent.parent
FILES = (
    'src/app/AppShell.jsx',
    'src/app/routes.js',
    'src/services/storage/collections.js',
    'src/services/storage/schemas.js',
    'src/services/storage/indexedDbAdapter.js',
    'src/services/backup.js',
)
NEW_MODULE = 'src/features/engineering/config-library'


def ensure_replace(text: str, needle: str, replacement: str, path: str) -> str:
    if needle not in text:
        raise RuntimeError(f'{path}: expected insertion point is missing: {needle[:75]!r}')
    return text.replace(needle, replacement, 1)


def patch(path: str, data: str) -> str:
    if path == 'src/app/AppShell.jsx':
        if 'import ConfigurationLibraryPage from' not in data:
            anchor = 'import TopologyPage from "../features/engineering/topology/TopologyPage.jsx";'
            newline = 'import ConfigurationLibraryPage from "../features/engineering/config-library/ConfigurationLibraryPage.jsx";\n'
            # Imports may be reordered in the future; top-level import works as an independent insertion.
            if anchor in data:
                data = data.replace(anchor, newline + anchor, 1)
            else:
                data = newline + data
        if 'case "Configuration Library":' not in data:
            data = ensure_replace(data,
                '      case "Quick Tools":',
                '      case "Configuration Library":\n        return <ConfigurationLibraryPage />;\n      case "Quick Tools":', path)
        return data
    if path == 'src/app/routes.js':
        if 'id: "Configuration Library"' not in data:
            pos = '  { id: "Developer Tools",'
            data = ensure_replace(data, pos,
                '  { id: "Configuration Library", path: "/configuration-library", group: "engineering", needsData: false, label: "Configuration Library" },\n' + pos, path)
        return data
    if path == 'src/services/storage/collections.js':
        m = re.search(r'import\s*\{([^}]+)\}\s*from\s*["\']\./schemas\.js["\'];', data)
        if not m: raise RuntimeError('collections.js: schema import not found')
        imports = [s.strip() for s in m.group(1).split(',') if s.strip()]
        if 'normConfig' not in imports:
            imports.append('normConfig')
            data = data[:m.start()] + 'import { ' + ', '.join(imports) + ' } from "./schemas.js";' + data[m.end():]
        if 'configs:' not in data:
            data = ensure_replace(data, 'export const COLLECTIONS = {',
                'export const COLLECTIONS = {\n  configs: { name: "configs", legacyKey: "cc-configs", normalize: normConfig },', path)
        return data
    if path == 'src/services/storage/schemas.js':
        if 'import { normalizeConfig }' not in data:
            data = 'import { normalizeConfig } from "../../features/engineering/config-library/configModel.js";\n' + data
        if 'export const normConfig = normalizeConfig;' not in data:
            data = ensure_replace(data, 'export const isObj =', 'export const normConfig = normalizeConfig;\nexport const isObj =', path)
        return data
    if path == 'src/services/storage/indexedDbAdapter.js':
        m = re.search(r'\bversion\s*=\s*(\d+)\s*,', data)
        if not m: raise RuntimeError('indexedDbAdapter.js: version not found')
        current = int(m.group(1))
        if current < 4:
            data = data[:m.start(1)] + '4' + data[m.end(1):]
        return data
    if path == 'src/services/backup.js':
        m = re.search(r'import\s*\{([^}]+)\}\s*from\s*["\']\./storage/schemas\.js["\'];', data)
        if not m: raise RuntimeError('backup.js: schema import not found')
        imports = [s.strip() for s in m.group(1).split(',') if s.strip()]
        if 'normConfig' not in imports:
            imports.append('normConfig')
            data = data[:m.start()] + 'import { ' + ', '.join(imports) + ' } from "./storage/schemas.js";' + data[m.end():]
        if 'key: "cc-configs"' not in data:
            data = ensure_replace(data, 'export const BACKUP_ITEMS = [',
                'export const BACKUP_ITEMS = [\n  { key: "cc-configs", label: "User network configurations", kind: "list", clean: (r) => cleanList(r, normConfig) },', path)
        return data
    raise ValueError(path)


def install(destination: Path) -> None:
    if not (destination / 'package.json').is_file():
        raise RuntimeError(f'Not a CCFS project folder (package.json missing): {destination}')
    if not (destination / 'src/app/AppShell.jsx').is_file():
        raise RuntimeError('AppShell.jsx not found. Check project path.')
    planned = {}
    for relative in FILES:
        target = destination / relative
        if not target.exists(): raise RuntimeError(f'Required CCFS file missing: {relative}')
        old = target.read_text(encoding='utf-8')
        new = patch(relative, old)
        planned[relative] = (old, new)
    source_dir = PACKAGE / NEW_MODULE
    if not source_dir.is_dir(): raise RuntimeError('Configuration Library module is missing in installer ZIP')
    # All preflight checks pass; only now modify files.
    written = []
    for relative, (old, new) in planned.items():
        if old == new:
            print(f'Unchanged {relative}')
            continue
        target = destination / relative
        backup = target.with_name(target.name + '.pre-phase33.bak')
        if not backup.exists(): backup.write_text(old, encoding='utf-8')
        target.write_text(new, encoding='utf-8')
        written.append(relative)
        print(f'Updated  {relative} (backup: {backup.name})')
    target_dir = destination / NEW_MODULE
    target_dir.mkdir(parents=True, exist_ok=True)
    for src in source_dir.rglob('*'):
        if src.is_dir(): continue
        rel = src.relative_to(source_dir)
        target = target_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and target.read_bytes() == src.read_bytes():
            print(f'Unchanged {target.relative_to(destination)}')
            continue
        if target.exists():
            backup = target.with_name(target.name + '.pre-phase33.bak')
            if not backup.exists(): shutil.copy2(target, backup)
        shutil.copy2(src, target)
        print(f'Installed {target.relative_to(destination)}')
    print('\nPhase 3.3 installed: Configuration Library is at #/configuration-library')
    print('Next: npm test && npm run lint && npm run build && npm run dev')
    print('Previous user data has not been reset or deleted.')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        print('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
        raise SystemExit(2)
    try: install(Path(sys.argv[1]).expanduser().resolve())
    except Exception as exc:
        print('Installation failed:', exc, file=sys.stderr)
        raise SystemExit(1)
