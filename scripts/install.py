from pathlib import Path
import shutil
import sys

SOURCE_MARK = 'function QuickToolsPage({ settings = {} }) {'
CSS_IMPORT = 'import "./styles/quicktools-focus.css";'

def install(project: Path):
    target = project / 'src' / 'QuickTools.jsx'
    css_target = project / 'src' / 'styles' / 'quicktools-focus.css'
    if not target.exists():
        raise RuntimeError(f'Tidak ditemukan: {target}')
    content = target.read_text(encoding='utf-8')
    if 'qtfs-tool-overlay' in content:
        print('QuickTools.jsx sudah menggunakan mode fullscreen, melewati patch JSX.')
    elif SOURCE_MARK not in content:
        raise RuntimeError('Struktur QuickTools.jsx berbeda. Installer berhenti agar kode lama tidak rusak.')
    else:
        # All original tool implementation and TOOLS registry remain intact.
        first = content.split(SOURCE_MARK, 1)[0]
        replacement = (Path(__file__).resolve().parent.parent / 'QuickToolsPage.replacement.jsx').read_text(encoding='utf-8')
        updated = first + replacement
        if CSS_IMPORT not in updated:
            updated = CSS_IMPORT + '\n' + updated
        backup = target.with_name('QuickTools.jsx.pre-fullscreen.bak')
        if not backup.exists():
            shutil.copy2(target, backup)
        target.write_text(updated, encoding='utf-8')
        print('OK: updated src/QuickTools.jsx; original tools remain unchanged.')
    css_target.parent.mkdir(parents=True, exist_ok=True)
    css_source = Path(__file__).resolve().parent.parent / 'src' / 'styles' / 'quicktools-focus.css'
    if css_target.exists():
        existing = css_target.read_bytes()
        new = css_source.read_bytes()
        if existing != new:
            backup = css_target.with_name('quicktools-focus.css.pre-fullscreen.bak')
            if not backup.exists():
                shutil.copy2(css_target, backup)
    shutil.copy2(css_source, css_target)
    print('OK: src/styles/quicktools-focus.css')
    print('Selesai. Jalankan npm run build, npm test, lalu npm run dev.')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Pemakaian: py scripts/install.py "D:\\Projects\\Command Center\\command-center"')
    try:
        install(Path(sys.argv[1]).expanduser().resolve())
    except Exception as error:
        raise SystemExit(f'Install gagal: {error}')
