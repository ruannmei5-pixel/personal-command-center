#!/usr/bin/env python3
"""Fail-closed and reversible CCFS Phase 5.4.5 installer (Python 3.10+)."""
from __future__ import annotations
import argparse
from datetime import datetime
from pathlib import Path
import shutil
import sys
import tempfile

MARK = 'CCFS_PHASE_5_4_5'
PAGE = 'src/features/ai/AIAssistantUnifiedPage.jsx'
PICKER = 'src/features/ai/ContextPicker.jsx'
NEW = [
 'src/features/ai/taskPlanningPrompt.mjs',
 'src/features/ai/components/TaskPlanningPanel.jsx',
 'src/features/ai/task-planning.css',
 'checks/ai.task-planning.spec.mjs',
]


def unique_replace(value: str, needle: str, new: str, label: str) -> str:
    count = value.count(needle)
    if count != 1:
        raise ValueError(f'{label}: expected one anchor but found {count}: {needle[:100]}')
    return value.replace(needle, new, 1)


def prepare(root: Path, payload: Path) -> dict[Path, bytes]:
    if not root.is_dir():
        raise ValueError(f'Project path does not exist: {root}')
    shell = root / 'src/app/AppShell.jsx'
    if not shell.is_file() or 'AIAssistantUnifiedPage.jsx' not in shell.read_text(encoding='utf-8-sig'):
        raise ValueError('Active route is not AIAssistantUnifiedPage.jsx. No changes made.')
    page = root / PAGE
    context = root / 'src/features/ai/ContextPicker.jsx'
    viewer = root / 'src/features/ai/components/ContextReviewPanel.jsx'
    if not all(p.is_file() for p in [page, context, viewer]):
        raise ValueError('Phase 5.4.3/5.4.4 prerequisites missing: Unified page, ContextPicker, or ContextReviewPanel.')
    context_code = context.read_text(encoding='utf-8-sig')
    if 'configs' not in context_code or 'ccfs:knowledge-permissions-updated' not in context_code or 'preview:selected.map(' not in context_code:
        raise ValueError('Phase 5.4.3 repair missing/incomplete. Install and verify that phase first.')
    original = page.read_text(encoding='utf-8-sig')
    if 'ContextReviewPanel' not in original or 'contextReceipts' not in original:
        raise ValueError('Phase 5.4.4 integration missing on active AI page.')

    if MARK in original:
        # Avoid masking a partial install; existing payload must match.
        if 'TaskPlanningPanel' not in original or 'onUsePrompt' not in original:
            raise ValueError('Detected incomplete previous 5.4.5 installation; manual review required.')
        updated = original
    else:
        updated = unique_replace(
            original,
            "import ContextPicker from './ContextPicker.jsx';",
            "import ContextPicker from './ContextPicker.jsx';\nimport TaskPlanningPanel from './components/TaskPlanningPanel.jsx';\nimport './task-planning.css';",
            PAGE,
        )
        anchor = '        <ContextReviewPanel approval={contextApproval} query={input} onChange={setContextApproval} provider={provider} />'
        insert = anchor + '\n        <TaskPlanningPanel disabled={busy || loading} currentPrompt={input} hasApprovedContext={Boolean(contextApproval?.items?.length)} onUsePrompt={prompt => { setInput(prompt); setContextApproval(null); }} />'
        updated = unique_replace(updated, anchor, insert, PAGE)
        updated = '// ' + MARK + ' — opt-in, draft-only AI task planning.\n' + updated

    # 5.4.5: search uses short keywords (<= 300), but source consent remains tied to
    # the exact full message. Fixes HTTP 400 for long planning prompts.
    if MARK in context_code:
        if 'searchTerm' not in context_code or 'goalMatch' not in context_code:
            raise ValueError('Incomplete 5.4.5 search patch detected; refusing to proceed.')
        updated_picker = context_code
    else:
        updated_picker = unique_replace(
            context_code,
            "  const [searchedQuery,setSearchedQuery]=useState('');",
            "  const [searchedQuery,setSearchedQuery]=useState('');\n  const [searchTerm,setSearchTerm]=useState('');",
            PICKER,
        )
        updated_picker = unique_replace(
            updated_picker,
            '    const q=query.trim();',
            "    const goalMatch = /^Tujuan:\\s*(.+)$/m.exec(query);\n    const q = (searchTerm.trim() || goalMatch?.[1]?.trim() || query.trim()).slice(0,300);",
            PICKER,
        )
        updated_picker = unique_replace(
            updated_picker,
            'setSearched(false);setSearchedQuery(q);onApprove(null);',
            'setSearched(false);setSearchedQuery(query.trim());onApprove(null);',
            PICKER,
        )
        updated_picker = unique_replace(
            updated_picker,
            '    <div className="ccfs-context-source-row">',
            '    <label className="ccfs-context-search-keywords">Kata kunci pencarian (opsional; maksimal 300 karakter)<input type="text" maxLength={300} value={searchTerm} placeholder="Contoh: OSPF area, VLAN, tugas jaringan" disabled={disabled||busy} onChange={e=>{setSearchTerm(e.target.value);setFound([]);setPicked([]);onApprove(null);setSearched(false);}} /></label>\n    <div className="ccfs-context-source-row">',
            PICKER,
        )
        updated_picker = '// ' + MARK + ' — short server search query, full-message approval binding.\n' + updated_picker
    out = {page: updated.encode('utf-8'), context: updated_picker.encode('utf-8')}
    for rel in NEW:
        dest = root / rel
        data = (payload / rel).read_bytes()
        if dest.exists() and dest.read_bytes() != data:
            raise ValueError(f'Existing file differs: {rel}. Refusing to overwrite user changes.')
        out[dest] = data
    return out


def install(root: Path, data: dict[Path, bytes], dry: bool) -> int:
    modified = [(p, b) for p, b in data.items() if not p.exists() or p.read_bytes() != b]
    print(f'CHECK OK: active page verified; Phase 5.4.3 and 5.4.4 prerequisites verified; {len(modified)} change(s); 0 database migrations.')
    if dry or not modified:
        return 0
    stamp = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    backup = root / '.ccfs-backups' / f'phase5-4-5-{stamp}'
    # All backups are made before touching any project file.
    for dest, _ in modified:
        if dest.exists():
            previous = backup / dest.relative_to(root)
            previous.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(dest, previous)
    installed = []
    try:
        for dest, content in modified:
            dest.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(mode='wb', dir=dest.parent, prefix='.ccfs-545-', delete=False) as tf:
                tf.write(content)
                temporary = Path(tf.name)
            try:
                temporary.replace(dest)
            finally:
                if temporary.exists():
                    temporary.unlink()
            installed.append(dest)
            print('Updated:', dest.relative_to(root))
    except Exception:
        print('Install failed, rolling back modified files...', file=sys.stderr)
        for dest in reversed(installed):
            previous = backup / dest.relative_to(root)
            if previous.exists():
                shutil.copy2(previous, dest)
            elif dest.exists():
                dest.unlink()
        raise
    print('Installation complete. Backup:', backup)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description='CCFS Phase 5.4.5 - safe, draft-only AI Task Planning')
    ap.add_argument('project', type=Path)
    ap.add_argument('--check', action='store_true', help='Check compatibility without modifying anything')
    args = ap.parse_args()
    root = args.project.expanduser().resolve()
    try:
        return install(root, prepare(root, Path(__file__).parent / 'payload'), args.check)
    except (ValueError, OSError) as exc:
        print('CHECK FAILED:', exc, file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
