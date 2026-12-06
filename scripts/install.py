#!/usr/bin/env python3
"""CCFS Phase 3.2+ patch: isolated CSS/sidebar/topology changes, no data resets."""
from pathlib import Path
import os
import shutil
import sys
import tempfile

BUNDLE = Path(__file__).resolve().parents[1]
FILES = [
    'src/components/layout/Sidebar.jsx',
    'src/styles/grouped-navigation.css',
    'src/features/engineering/topology/deviceCatalog.js',
    'src/features/engineering/topology/simulation.js',
    'src/features/engineering/topology/PcTerminal.jsx',
    'src/features/engineering/topology/topologyModel.js',
    'src/features/engineering/topology/TopologyPage.jsx',
    'src/features/engineering/topology/topology.css',
    'src/features/engineering/topology/__tests__/topologyPlus.test.js',
]
REQUIRED = [
    'package.json',
    'src/components/layout/Sidebar.jsx',
    'src/styles/grouped-navigation.css',
    'src/features/engineering/topology/TopologyPage.jsx',
    'src/features/engineering/topology/topologyModel.js',
    'src/services/storage/collections.js',
]

def main():
    if len(sys.argv) < 2 or len(sys.argv) > 3 or (len(sys.argv) == 3 and sys.argv[2] != '--dry-run'):
        raise ValueError('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center" [--dry-run]')
    root = Path(sys.argv[1]).expanduser().resolve()
    dry = '--dry-run' in sys.argv
    for item in REQUIRED:
        if not (root / item).is_file():
            raise RuntimeError(f'Missing {item} in {root}. Install Navigation + Phase 3.2 first.')
    if 'topologies:' not in (root / 'src/services/storage/collections.js').read_text(encoding='utf-8'):
        raise RuntimeError('Topology repository not registered; run Phase 3.2 installer first.')
    needed = [(BUNDLE / rel, root / rel) for rel in FILES]
    for src, _ in needed:
        if not src.is_file():
            raise RuntimeError(f'Package incomplete: {src}')
    writes = [(src, dst) for src, dst in needed if (not dst.exists()) or src.read_bytes() != dst.read_bytes()]
    if not writes:
        print('Already up-to-date: no files changed')
        return
    for src, dst in writes:
        print(('WOULD UPDATE' if dry else 'UPDATE'), dst.relative_to(root))
    if dry:
        return
    # Create backups before changes. Never delete or modify browser data.
    for _, dst in writes:
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.is_file():
            backup = dst.with_name(dst.name + '.before-topology-plus.bak')
            if not backup.exists():
                shutil.copy2(dst, backup)
    for src, dst in writes:
        fd, temp = tempfile.mkstemp(prefix='.ccfs-patch-', dir=dst.parent)
        try:
            with os.fdopen(fd, 'wb') as fh:
                fh.write(src.read_bytes())
            os.replace(temp, dst)
        finally:
            if os.path.exists(temp):
                os.unlink(temp)
    print('\nPatch installed. Restart Vite; visit #/network-topology.')
    print('Run npm test && npm run lint && npm run build && npm run dev')

if __name__ == '__main__':
    try:
        main()
    except (ValueError, RuntimeError, OSError) as exc:
        raise SystemExit(f'INSTALL ERROR: {exc}')
