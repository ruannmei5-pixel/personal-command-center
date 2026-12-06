#!/usr/bin/env python3
"""Minimal, idempotent, fail-closed Mermaid syntax-error hotfix for CCFS."""
import argparse
from datetime import datetime
from pathlib import Path
import os
import shutil
import sys
import tempfile

RENDERER = Path('src/features/ai/components/AiMessageRenderer.jsx')
EXTRA = [
    Path('src/features/ai/components/mermaidSafety.mjs'),
    Path('checks/ai.mermaid-safety.spec.mjs'),
]
PAYLOAD = Path(__file__).resolve().parent / 'payload'
IMPORT = "import { renderSafeMermaidSvg } from './mermaidSafety.mjs';"
OLD_RENDER = 'const { svg } = await mermaid.render(`ccfs_${stableId}`, code);'
NEW_RENDER = '''const svg = await renderSafeMermaidSvg(mermaid, code, `ccfs_${stableId}`);
        if (!svg) {
          if (active) setState('invalid');
          return;
        }'''


def fail(message):
    raise ValueError(message)


def transform(source):
    if 'function MermaidDiagram({ code })' not in source or '<ReactMarkdown' not in source:
        fail('AiMessageRenderer.jsx tidak sesuai dengan renderer Phase 5.2 yang didukung. Tidak ada perubahan.')
    if IMPORT not in source:
        anchor = "import remarkGfm from 'remark-gfm';"
        if source.count(anchor) != 1:
            fail('Import remarkGfm tidak sesuai; patch dibatalkan.')
        source = source.replace(anchor, anchor + '\n' + IMPORT, 1)
    if 'suppressErrorRendering: true,' not in source:
        anchor = '        startOnLoad: false,'
        if source.count(anchor) != 1:
            fail('Konfigurasi Mermaid tidak sesuai; patch dibatalkan.')
        source = source.replace(anchor, anchor + '\n        suppressErrorRendering: true,', 1)
    if OLD_RENDER in source:
        if source.count(OLD_RENDER) != 1:
            fail('Ditemukan lebih dari satu pemanggilan Mermaid render; patch dibatalkan.')
        source = source.replace(OLD_RENDER, NEW_RENDER, 1)
    elif NEW_RENDER not in source:
        fail('Pemanggilan mermaid.render tidak sesuai; patch dibatalkan.')
    if source.count(IMPORT) != 1 or source.count(NEW_RENDER) != 1 or source.count('suppressErrorRendering: true,') != 1:
        fail('Pemeriksaan konsistensi patch gagal.')
    if "securityLevel: 'strict'" not in source or 'startOnLoad: false,' not in source:
        fail('Pengaturan keamanan Mermaid hilang; patch dibatalkan.')
    return source


def write_atomic(target, data):
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_name = None
    try:
        with tempfile.NamedTemporaryFile(mode='wb', prefix='.ccfs-temp-', dir=target.parent, delete=False) as tmp:
            tmp_name = tmp.name
            tmp.write(data)
        os.replace(tmp_name, target)
    finally:
        if tmp_name and os.path.exists(tmp_name):
            os.unlink(tmp_name)


def run():
    cli = argparse.ArgumentParser(description='CCFS Mermaid 12 syntax error containment hotfix')
    cli.add_argument('project_path', help='Path to local command-center repository')
    cli.add_argument('--check', action='store_true', help='Read-only preflight')
    args = cli.parse_args()
    root = Path(args.project_path).expanduser().resolve()
    target = root / RENDERER
    if not (root / 'package.json').is_file() or not target.is_file():
        fail('Folder proyek tidak valid: package.json atau AiMessageRenderer.jsx tidak ditemukan.')
    package = (root / 'package.json').read_text(encoding='utf-8')
    if '"mermaid"' not in package or '"react-markdown"' not in package:
        fail('Dependensi Mermaid / react-markdown tidak ditemukan di package.json.')
    original = target.read_text(encoding='utf-8')
    updated = transform(original)
    changes = {}
    if updated != original:
        changes[RENDERER] = updated.encode('utf-8')
    for path in EXTRA:
        desired = (PAYLOAD / path).read_bytes()
        dest = root / path
        if dest.exists():
            if not dest.is_file() or dest.read_bytes() != desired:
                fail(f'File {path} sudah ada dengan isi berbeda; installer tidak akan menimpa.')
        else:
            changes[path] = desired

    if args.check:
        print(f'CHECK OK: renderer kompatibel; {len(changes)} file akan dibuat/diperbarui.')
        print('Database, Chat History, ContextPicker, dan Task Planning tidak akan diubah.')
        return
    if not changes:
        print('ALREADY INSTALLED: semua komponen hotfix sudah sesuai.')
        return
    now = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup = root / '.ccfs-backups' / ('mermaid-resilience-' + now)
    originals = {}
    written = []
    for relative in changes:
        dest = root / relative
        originals[relative] = dest.read_bytes() if dest.is_file() else None
    try:
        for relative, old in originals.items():
            if old is not None:
                dest = backup / relative
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(old)
        for relative, content in changes.items():
            dest = root / relative
            write_atomic(dest, content)
            written.append(relative)
    except Exception:
        for relative in reversed(written):
            dest = root / relative
            old = originals[relative]
            if old is None:
                dest.unlink(missing_ok=True)
            else:
                write_atomic(dest, old)
        raise
    print('INSTALLATION OK: Mermaid syntax errors are contained in the chat renderer.')
    print('Backup:', backup)
    for path in written:
        print(' -', path.as_posix())


if __name__ == '__main__':
    try:
        run()
    except Exception as exc:
        print('INSTALLER STOPPED:', str(exc), file=sys.stderr)
        sys.exit(1)
