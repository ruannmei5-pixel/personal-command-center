#!/usr/bin/env python3
"""Safely add a click-to-zoom viewer to AI Mermaid diagrams and Markdown images.
Run: py install.py "D:\\Projects\\Command Center\\command-center" --check
     py install.py "D:\\Projects\\Command Center\\command-center"
"""
import argparse
import difflib
import hashlib
from pathlib import Path
import shutil
import sys
from datetime import datetime

ROOT = Path(__file__).resolve().parent
FILE_DIR = ROOT / 'files'
RENDERER = Path('src/features/ai/components/AiMessageRenderer.jsx')
NEW = [Path('src/features/ai/components/TopologyZoomViewer.jsx'), Path('src/features/ai/components/topology-zoom.css')]


def modify(source):
    if "from './TopologyZoomViewer.jsx'" in source:
        required = ['<TopologyZoomViewer', 'ZoomableMarkdownImage', 'setZoomOpen']
        if all(part in source for part in required):
            return source, True
        raise ValueError('Renderer memiliki instalasi zoom parsial. Tidak diubah; periksa file secara manual.')
    patches = [
        ("import { renderSafeMermaidSvg } from './mermaidSafety.mjs';",
         "import { renderSafeMermaidSvg } from './mermaidSafety.mjs';\nimport { TopologyZoomViewer, ZoomableMarkdownImage } from './TopologyZoomViewer.jsx';"),
        ("  const [state, setState] = useState('loading');",
         "  const [state, setState] = useState('loading');\n  const [zoomOpen, setZoomOpen] = useState(false);"),
        ('    <div className="ccfs-ai-diagram-heading">Network diagram <span>Mermaid</span></div>',
         '    <div className="ccfs-ai-diagram-heading">Network diagram <span>Mermaid</span></div>\n    {state === \'ready\' && <button type="button" className="ccfs-ai-zoom-diagram" onClick={() => setZoomOpen(true)}>Perbesar diagram</button>}'),
        ('    <div ref={ref} className="ccfs-ai-diagram-canvas" aria-label="Diagram topologi" />',
         '    <div ref={ref} className="ccfs-ai-diagram-canvas" aria-label="Diagram topologi" />\n    <TopologyZoomViewer open={zoomOpen && state === \'ready\'} onClose={() => setZoomOpen(false)} sourceRef={ref} title="Diagram topologi jaringan" />'),
        ('        table: ({ children }) => <div className="ccfs-ai-table-scroll"><table>{children}</table></div>,',
         '        table: ({ children }) => <div className="ccfs-ai-table-scroll"><table>{children}</table></div>,\n        img: ({ src, alt, ...props }) => <ZoomableMarkdownImage src={src} alt={alt} {...props} />,'),
    ]
    out = source
    for old, replacement in patches:
        count = out.count(old)
        if count != 1:
            raise ValueError(f'Marker kompatibilitas tidak cocok ({count}x): {old[:95]}')
        out = out.replace(old, replacement, 1)
    return out, False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('project', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    project = args.project.expanduser().resolve()
    source_path = project / RENDERER
    active_path = project / 'src/features/ai/AIAssistantUnifiedPage.jsx'
    if not source_path.is_file() or not active_path.is_file():
        sys.exit('CHECK FAILED: Tidak menemukan renderer atau AI Assistant Unified. Tidak ada perubahan.')
    if 'AiMessageRenderer' not in active_path.read_text(encoding='utf-8'):
        sys.exit('CHECK FAILED: Halaman AI aktif tidak memakai AiMessageRenderer. Tidak ada perubahan.')
    before = source_path.read_text(encoding='utf-8')
    if 'renderSafeMermaidSvg' not in before:
        sys.exit('CHECK FAILED: Hotfix keamanan Mermaid belum ditemukan. Pasang hotfix Mermaid terlebih dahulu.')
    try:
        after, installed = modify(before)
    except ValueError as e:
        sys.exit(f'CHECK FAILED: {e}\nTidak ada perubahan.')
    assets = [(NEW[0], (FILE_DIR / 'TopologyZoomViewer.jsx').read_bytes()), (NEW[1], (FILE_DIR / 'topology-zoom.css').read_bytes())]
    for path, data in assets:
        target = project / path
        if target.exists() and target.read_bytes() != data:
            sys.exit(f'CHECK FAILED: {path} sudah ada dengan isi berbeda. Tidak ditimpa.')
    print('Project:', project)
    print('Renderer safety: OK')
    print('Active AI page: OK')
    print('Installer state:', 'already installed' if installed else 'ready')
    print('Planned files: renderer + 2 zoom viewer assets')
    if args.check:
        print('CHECK OK. Tidak ada file yang diubah.')
        return
    if installed and all((project / rel).exists() for rel in NEW):
        print('ALREADY INSTALLED. Tidak ada perubahan.')
        return
    backup = project / '.ccfs-backups' / ('topology-zoom-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True, exist_ok=False)
    changes = []
    try:
        if not installed:
            dest = backup / RENDERER
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source_path, dest)
            if source_path.read_text(encoding='utf-8') != before:
                raise RuntimeError('Renderer berubah sejak preflight. Pemasangan dibatalkan.')
            source_path.write_text(after, encoding='utf-8')
            changes.append(('restore', source_path, dest))
        for rel, data in assets:
            dest = project / rel
            if dest.exists():
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            changes.append(('remove', dest, None))
        print('INSTALL OK. Backup:', backup)
        print('Jalankan: npm run build; npm run lint; lalu tes diagram dan gambar di browser.')
    except Exception as e:
        for operation, dest, prior in reversed(changes):
            try:
                if operation == 'restore': shutil.copy2(prior, dest)
                elif operation == 'remove': dest.unlink(missing_ok=True)
            except Exception:
                print('WARNING: Rollback gagal untuk:', dest)
        sys.exit(f'INSTALL FAILED (rollback attempted): {e}')

if __name__ == '__main__':
    main()
