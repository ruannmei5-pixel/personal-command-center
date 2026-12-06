#!/usr/bin/env python3
"""CCFS Phase 5.5.1 installer. Only 1 additive edit to the AI page; guarded and rollback-safe."""
import argparse
import datetime as dt
import os
from pathlib import Path
import shutil
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PAYLOAD = ROOT / 'payload'
TARGET = Path('src/features/ai/AIAssistantUnifiedPage.jsx')
NEW_FILES = [
    Path('src/features/ai/healthMonitor.mjs'),
    Path('src/features/ai/components/AiHealthMonitor.jsx'),
    Path('src/features/ai/ai-health-monitor.css'),
    Path('checks/ai.health-monitor.spec.mjs'),
]
IMPORT_ANCHOR = "import AiMessageRenderer from './components/AiMessageRenderer.jsx';"
NEW_IMPORT = "import AiHealthMonitor from './components/AiHealthMonitor.jsx';"
PROVIDER_ANCHOR = '<div className="ccfs-ai-privacy">'
NEW_RENDER = '<AiHealthMonitor />'

class Blocked(Exception):
    pass

def require_once(text, needle, name):
    matches = text.count(needle)
    if matches != 1:
        raise Blocked(f'{name}: expected 1 matching anchor, found {matches}. No changes made.')

def make_patch(source):
    # Phase 5.5.1 never changes AppShell, routing, task props, or chat/permission logic.
    installed_import = NEW_IMPORT in source
    installed_render = NEW_RENDER in source
    if installed_import != installed_render:
        raise Blocked('Partial Phase 5.5.1 detected; manual inspection required.')
    require_once(source, IMPORT_ANCHOR, 'AI renderer import')
    require_once(source, PROVIDER_ANCHOR, 'Provider panel')
    if 'ccfs-ai-side' not in source or '/api/sync/ai' not in source:
        raise Blocked('Expected CCFS authenticated AI Assistant is not present.')
    if installed_import:
        require_once(source, NEW_IMPORT, 'Installed monitor import')
        require_once(source, NEW_RENDER, 'Installed monitor component')
        return source, True
    line_end = '\r\n' if '\r\n' in source else '\n'
    updated = source.replace(IMPORT_ANCHOR, IMPORT_ANCHOR + line_end + NEW_IMPORT, 1)
    # Insert *inside* the existing AI Provider panel, directly before privacy details.
    updated = updated.replace(PROVIDER_ANCHOR, NEW_RENDER + PROVIDER_ANCHOR, 1)
    return updated, False

def atomic_write(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.ccfs-551-', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(content)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

def preflight(project):
    page = project / TARGET
    if not (project / 'package.json').is_file() or not page.is_file():
        raise Blocked('Not a CCFS project root (package.json or AI page missing).')
    if not all((PAYLOAD / p).is_file() for p in NEW_FILES):
        raise Blocked('Incomplete installer: payload missing. Extract the ENTIRE ZIP before installing.')
    original_bytes = page.read_bytes()
    try:
        original = original_bytes.decode('utf-8')
    except UnicodeDecodeError:
        raise Blocked('AI page is not valid UTF-8.') from None
    patched, already = make_patch(original)
    if not patched.endswith('\n') and original.endswith('\n'):
        raise Blocked('Unexpected page ending.')
    for path in NEW_FILES:
        target = project / path
        if target.exists() and (not target.is_file() or target.read_bytes() != (PAYLOAD/path).read_bytes()):
            raise Blocked(f'Existing file differs: {path}. Refusing to overwrite user code.')
    return original_bytes, patched.encode('utf-8'), already

def install(project, check):
    original, modified, already = preflight(project)
    if check:
        print('CHECK OK - no files modified' + (' (already installed)' if already else ''))
        return
    if already:
        print('ALREADY INSTALLED - no files modified')
        return
    backup = project / '.ccfs-backups' / ('ai-health-551-' + dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True, exist_ok=False)
    page = project / TARGET
    backup_page = backup / TARGET
    backup_page.parent.mkdir(parents=True, exist_ok=True)
    backup_page.write_bytes(original)
    created = []
    try:
        for rel in NEW_FILES:
            destination = project / rel
            if destination.exists():
                continue  # Exact matching file, already validated.
            atomic_write(destination, (PAYLOAD/rel).read_bytes())
            created.append(destination)
        atomic_write(page, modified)
    except Exception:
        atomic_write(page, original)
        for destination in reversed(created):
            destination.unlink(missing_ok=True)
        raise
    print('INSTALL OK - AI Health Monitor added to existing AI Provider panel')
    print('CODE BACKUP:', backup)
    print('NEXT: node --test checks/ai.health-monitor.spec.mjs && npm run build && npm run lint')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='CCFS Phase 5.5.1 safe installer')
    parser.add_argument('project', help='CCFS project root directory')
    parser.add_argument('--check', action='store_true', help='Read-only compatibility check')
    options = parser.parse_args()
    try:
        install(Path(options.project).expanduser().resolve(), options.check)
    except Blocked as e:
        print('INSTALL BLOCKED:', e)
        sys.exit(2)
    except OSError as e:
        print('INSTALL ERROR:', e)
        sys.exit(3)
