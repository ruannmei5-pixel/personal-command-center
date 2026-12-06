#!/usr/bin/env python3
"""CCFS Usage Analytics visibility-only CSS hotfix. No JS, data, backend changes."""
import argparse
from pathlib import Path
from datetime import datetime
import shutil
import sys

MARK = 'CCFS_USAGE_VISIBILITY_FIX_553'
CSS = '''
/* CCFS_USAGE_VISIBILITY_FIX_553: ensure mounted analytics is visible in AI Provider.
   Scoped override; no changes to chat, metrics, storage, or API requests. */
.ccfs-ai-focus-page .ccfs-ai-focus-grid .ccfs-ai-side > .ccfs-ai-usage {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  position: static !important;
  transform: none !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0;
  flex: 0 0 auto;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  order: 1 !important;
  overflow: visible;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-soft);
}
.ccfs-ai-focus-page .ccfs-ai-focus-grid .ccfs-ai-side > .ccfs-ai-health {
  order: 0 !important;
  flex-shrink: 0;
}
.ccfs-ai-focus-page .ccfs-ai-focus-grid .ccfs-ai-side > .ccfs-ai-privacy {
  order: 2 !important;
  flex-shrink: 0;
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary {
  display: flex !important;
  visibility: visible !important;
  opacity: 1 !important;
  min-height: 42px;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  cursor: pointer;
  padding: 12px;
  list-style: none;
  color: var(--text);
  background: transparent;
  font-size: 12px;
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary::-webkit-details-marker { display: none; }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary > svg { flex: 0 0 auto; color: var(--accent); }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary > strong { flex: 1; min-width: 105px; }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary > small { font-size: 10px; color: var(--muted); }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage[open] > summary { border-bottom: 1px solid var(--border); }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > .ccfs-ai-usage-content {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  color: var(--text);
  font-size: 11px;
  overflow-wrap: anywhere;
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage .ccfs-ai-usage-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage .ccfs-ai-usage-metrics > div {
  display: grid;
  gap: 3px;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 9px;
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage .ccfs-ai-usage-metrics strong { font-size: 16px; }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage .ccfs-ai-usage-metrics small { color: var(--muted); font-size: 10px; }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage .ccfs-ai-usage-providers > div {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage :is(p, small, span, strong) { overflow-wrap: anywhere; }
.ccfs-ai-focus-page .ccfs-ai-side > .ccfs-ai-usage > summary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
'''

def fail(msg):
    print('INSTALL BLOCKED: ' + msg)
    sys.exit(2)

def run():
    arg = argparse.ArgumentParser(description='CCFS AI Usage Analytics CSS visibility hotfix')
    arg.add_argument('project', type=Path)
    arg.add_argument('--check', action='store_true', help='Preflight only, never changes files')
    opt = arg.parse_args()
    root = opt.project.resolve()
    css = root/'src/features/ai/ai-focus-layout.css'
    page = root/'src/features/ai/AIAssistantUnifiedPage.jsx'
    usage = root/'src/features/ai/components/AiUsageAnalytics.jsx'
    metrics_css = root/'src/features/ai/ai-usage-analytics.css'
    if not root.is_dir(): fail('Folder proyek tidak ditemukan.')
    for f in (css, page, usage, metrics_css):
        if not f.is_file(): fail('File wajib tidak ditemukan: '+str(f.relative_to(root)))
    try:
        p = page.read_text(encoding='utf-8-sig')
        u = usage.read_text(encoding='utf-8-sig')
        c = css.read_bytes()
        cstr = c.decode('utf-8-sig')
    except (OSError, UnicodeError) as ex: fail('Gagal membaca file: '+str(ex))
    for text, name in [('ccfs-ai-focus-page','focus layout'), ('AiUsageAnalytics','Analytics import'), ('<AiUsageAnalytics />','Analytics mounted'), ('<AiHealthMonitor />','Health Monitor mounted'), ('ccfs-ai-privacy','Privacy Controls mounted')]:
        if text not in p: fail('Pemeriksaan integrasi gagal: '+name)
    if 'className="ccfs-ai-usage"' not in u or 'className="ccfs-ai-usage-content"' not in u: fail('Struktur komponen Analytics tidak dikenal.')
    if '.ccfs-ai-focus-grid' not in cstr: fail('File CSS focus layout tidak sesuai proyek.')
    if MARK in cstr:
        if CSS.strip() in cstr.replace('\r\n','\n'):
            print('CHECK OK - already installed, no changes needed' if opt.check else 'INSTALL OK - already installed; no changes')
            return
        fail('Penanda hotfix ada tetapi isinya berbeda. Tidak ditimpa.')
    if opt.check:
        print('CHECK OK - no files modified; CSS-only hotfix applicable')
        return
    backup_root=root/'.ccfs-backups'/('ai-usage-css-'+datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup=backup_root/'src/features/ai/ai-focus-layout.css'
    backup.parent.mkdir(parents=True, exist_ok=False)
    shutil.copy2(css,backup)
    nl='\r\n' if b'\r\n' in c else '\n'
    try:
        with css.open('ab') as out:
            out.write((nl + CSS.replace('\n', nl)).encode('utf-8'))
    except Exception as e:
        shutil.copy2(backup,css)
        fail('Gagal menulis CSS, file awal dipulihkan: '+str(e))
    print('INSTALL OK - CSS only. Backup:',backup_root)
    print('Next: npm run build; refresh with Ctrl+Shift+R.')

if __name__ == '__main__':
    run()
