#!/usr/bin/env python3
"""CCFS Phase 5.4.3 installer: opt-in Configuration Library retrieval.
Fail closed on missing source anchors. No database modifications.
"""
from __future__ import annotations
import argparse
import datetime
from pathlib import Path
import shutil
import sys

MARK = 'CCFS_PHASE_5_4_3'

def replace_one(src: str, old: str, new: str, label: str) -> str:
    count = src.count(old)
    if count != 1:
        raise ValueError(f'{label}: expected one matching anchor, found {count}. No files changed.')
    return src.replace(old, new, 1)

def plan(root: Path) -> dict[Path, str]:
    paths = [
        'backend/src/ai/retrieval.mjs',
        'backend/src/ai/retrievalRoutes.js',
        'backend/src/ai/routes.js',
        'src/features/ai/ContextPicker.jsx',
        'src/features/ai/KnowledgeAccessPanel.jsx',
    ]
    original = {}
    for name in paths:
        p = root / name
        if not p.is_file():
            raise ValueError(f'Missing {name}; Phase 5.4.2 must be installed first.')
        original[name] = p.read_text(encoding='utf-8-sig')
    changed = {}

    name = paths[0]; src = original[name]
    if MARK not in src:
        old = "  if (collection === 'notes') {\n    return { collection, recordId, title: excerpt(payload.title || 'Untitled note', 140), snippet: excerpt(payload.content || '', 900) };\n  }\n  return null;"
        new = "  if (collection === 'notes') {\n    return { collection, recordId, title: excerpt(payload.title || 'Untitled note', 140), snippet: excerpt(payload.content || '', 900) };\n  }\n  // CCFS_PHASE_5_4_3: Configuration Library preview, never raw full configuration.\n  if (collection === 'configs') {\n    return { collection, recordId, title: excerpt(payload.title || 'Untitled configuration', 140),\n      snippet: safeConfigPreview(payload.code || '', 800) };\n  }\n  return null;"
        src = replace_one(src,old,new,name)
        prefix = """// CCFS_PHASE_5_4_3: Defense in depth. This is best-effort masking, NOT a guarantee.\n// Users must review a snippet before approving cloud disclosure.\nfunction safeConfigPreview(value, max = 800) {\n  const source = String(value ?? '').slice(0, 24000);\n  const pem = source.replace(/-----BEGIN [^-\\r\\n]*PRIVATE KEY-----[\\s\\S]*?-----END [^-\\r\\n]*PRIVATE KEY-----/gi, '[REDACTED PRIVATE KEY]');\n  const lines = pem.split(/\\r?\\n/).map(line => {\n    if (/(?:password|passwd|passphrase|secret|api[_ -]?key|access[_ -]?token|bearer\\s|authorization|private[_ -]?key|client[_ -]?secret|snmp[_ -]?community|\\bcommunity\\s+\\S+)/i.test(line)) return '[REDACTED: credential-like line]';\n    return line;\n  });\n  return lines.join('\\n').trim().slice(0, max);\n}\n\n"""
        src = replace_one(src, "const norm = value =>",prefix+"const norm = value =>",name+' preview helper')
    changed[name]=src

    name=paths[1];src=original[name]
    if MARK not in src:
        src=replace_one(src,"z.enum(['tasks','notes'])).min(1).max(2)","z.enum(['tasks','notes','configs'])).min(1).max(3)",name)
        src=replace_one(src,"'Tulis query 2-300 karakter dan pilih Tasks/Notes.'","'Tulis query 2-300 karakter dan pilih Tasks, Notes, atau Configs.'",name)
        src="// CCFS_PHASE_5_4_3: Configuration Library retrieval enabled with opt-in permissions.\n"+src
    changed[name]=src

    name=paths[2];src=original[name]
    if MARK not in src:
        src=replace_one(src,"collection:z.enum(['tasks','notes'])","collection:z.enum(['tasks','notes','configs'])",name)
        src="// CCFS_PHASE_5_4_3: Permit approved config excerpts through existing server-side validation.\n"+src
    changed[name]=src

    name=paths[3];src=original[name]
    if MARK not in src:
        if 'export default function ContextPicker' not in src or 'onApprove' not in src:
            raise ValueError('ContextPicker changed unexpectedly; refusing to replace it.')
        # Phase 5.4.4 carries additional approval.preview for ContextReviewPanel.
        # Preserve that integration when upgrading from the older Phase 5.4.2 picker.
        has_viewer = 'CCFS_PHASE_5_4_4' in src or 'preview:selected.map(' in src
        picker=(Path(__file__).parent/'payload'/'ContextPicker.jsx').read_text(encoding='utf-8')
        if has_viewer:
            anchor="onApprove({query:query.trim(),items:selected.map(x=>({collection:x.collection,recordId:x.recordId,digest:x.digest}))});"
            preview="onApprove({query:query.trim(),items:selected.map(x=>({collection:x.collection,recordId:x.recordId,digest:x.digest})),preview:selected.map(x=>({collection:x.collection,recordId:x.recordId,title:x.title,snippet:x.snippet}))});"
            picker=replace_one(picker,anchor,preview,'Phase 5.4.4 review preservation')
            picker='// CCFS_PHASE_5_4_4: Context approval includes the preview for user review.\n'+picker
        src=picker
    changed[name]=src

    name=paths[4];src=original[name]
    if MARK not in src:
        src=replace_one(src, "setNotice('Pengaturan izin berhasil disimpan. Pencarian Tasks/Notes tersedia atas permintaan dan tetap memerlukan persetujuan sebelum dikirim.');",
           "setNotice('Izin berhasil disimpan. Sumber yang diizinkan dapat dicari atas permintaan; kirim ke AI hanya setelah persetujuan.');window.dispatchEvent(new Event('ccfs:knowledge-permissions-updated'));",name)
        src=replace_one(src, "<strong>ON-DEMAND (Phase 5.4.2) · Tasks &amp; Notes</strong>","<strong>ON-DEMAND (Phase 5.4.3) · Tasks, Notes &amp; Configuration Library</strong>",name)
        src=replace_one(src,"Smart Retrieval dapat mencari Tasks/Notes yang diizinkan.","Smart Retrieval dapat mencari Tasks, Notes, dan Configuration Library yang diizinkan.",name)
        src="// CCFS_PHASE_5_4_3: Permissions refresh the picker immediately after saving.\n"+src
    changed[name]=src

    testp=root/'backend/checks/ai.retrieval.configs.spec.mjs'
    payload=(Path(__file__).parent/'payload'/'ai.retrieval.configs.spec.mjs').read_text(encoding='utf-8')
    if testp.exists() and testp.read_text(encoding='utf-8')!=payload:
        raise ValueError('Existing ai.retrieval.configs.spec.mjs differs; preserving local changes. No files changed.')
    changed[str(testp.relative_to(root))]=payload
    return {root/key: value for key,value in changed.items()}

def main():
    ap=argparse.ArgumentParser(description='CCFS Phase 5.4.3 — Knowledge Base / Configuration Library search')
    ap.add_argument('project_root',type=Path)
    ap.add_argument('--check', action='store_true')
    args=ap.parse_args()
    root=args.project_root.expanduser().resolve()
    try:
        changes=plan(root)
        altered=[p for p,body in changes.items() if not p.exists() or p.read_text(encoding='utf-8-sig')!=body]
        if args.check:
            print('CHECK OK: target anchors match, install can proceed.')
            print(f'{len(altered)} files need updating; 0 database migrations.')
            return
        if not altered:
            print('Already installed: no modifications necessary.')
            return
        backup=root/'.ccfs-backups'/('phase5-4-3-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
        for path in altered:
            if path.exists():
                destination=backup/path.relative_to(root)
                destination.parent.mkdir(parents=True,exist_ok=True)
                shutil.copy2(path,destination)
        try:
            for path in altered:
                path.parent.mkdir(parents=True,exist_ok=True)
                tmp=path.with_suffix(path.suffix+'.ccfs-tmp')
                tmp.write_text(changes[path],encoding='utf-8')
                tmp.replace(path)
        except Exception:
            for path in altered:
                saved=backup/path.relative_to(root)
                if saved.exists():shutil.copy2(saved,path)
                elif path.exists():path.unlink()
            raise
        print('Installation complete:',len(altered),'files.')
        print('Backup:',backup)
        print('Restart backend port 4320 and Vite port 5173 before testing.')
    except Exception as error:
        print('ERROR:',error,file=sys.stderr)
        sys.exit(1)

if __name__=='__main__':main()
