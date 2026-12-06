#!/usr/bin/env python3
"""Install guided cables + simulated terminal into an existing CCFS topology module."""
from pathlib import Path
import os
import shutil
import sys
import tempfile

BASE = Path(__file__).resolve().parents[1]
FILES = [
    'src/features/engineering/topology/TopologyPage.jsx',
    'src/features/engineering/topology/topologyModel.js',
    'src/features/engineering/topology/topology.css',
    'src/features/engineering/topology/DeviceTerminal.jsx',
    'src/features/engineering/topology/terminalModel.js',
    'src/features/engineering/topology/__tests__/terminalModel.test.js',
]
REQUIRED = [
    'package.json',
    'src/app/AppShell.jsx',
    'src/features/engineering/topology/TopologyPage.jsx',
    'src/features/engineering/topology/topologyModel.js',
    'src/features/engineering/topology/deviceCatalog.js',
    'src/features/engineering/topology/simulation.js',
    'src/services/storage/collections.js',
]


def main():
    if len(sys.argv) not in [2,3] or (len(sys.argv)==3 and sys.argv[2] != '--dry-run'):
        raise ValueError('Usage: py scripts/install.py "D:\\Projects\\Command Center\\command-center" [--dry-run]')
    root=Path(sys.argv[1]).expanduser().resolve()
    dry=len(sys.argv)==3
    for rel in REQUIRED:
        if not (root/rel).is_file():
            raise RuntimeError(f'Missing {rel}. Install Phase 3.2 and its topology upgrade first.')
    if 'topologies:' not in (root/'src/services/storage/collections.js').read_text(encoding='utf-8'):
        raise RuntimeError('Topology repository is not registered; stop and install Phase 3.2 first.')
    for rel in FILES:
        if not (BASE/rel).is_file():
            raise RuntimeError(f'Package missing {rel}')
    changes=[(BASE/rel,root/rel) for rel in FILES if not (root/rel).exists() or (root/rel).read_bytes() != (BASE/rel).read_bytes()]
    if not changes:
        print('Already installed. Nothing changed.')
        return
    for src,dest in changes:
        print(('WOULD INSTALL' if dry else 'INSTALL'),dest.relative_to(root))
    if dry:
        return
    for src,dest in changes:
        dest.parent.mkdir(parents=True,exist_ok=True)
        if dest.is_file():
            backup=dest.with_name(dest.name+'.pre-guided-terminal.bak')
            if not backup.exists():
                shutil.copy2(dest,backup)
    for src,dest in changes:
        fd,temp=tempfile.mkstemp(prefix='.ccfs-guided-',dir=dest.parent)
        try:
            with os.fdopen(fd,'wb') as fh:
                fh.write(src.read_bytes())
            os.replace(temp,dest)
        finally:
            if os.path.exists(temp):
                os.unlink(temp)
    print('\nDone. Restart Vite and visit http://localhost:5173/#/network-topology')
    print('Then run npm test, npm run lint, npm run build.')


if __name__=='__main__':
    try:
        main()
    except (RuntimeError, ValueError, OSError) as exc:
        raise SystemExit(f'INSTALL ERROR: {exc}')
