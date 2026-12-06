from pathlib import Path
import sys, shutil, datetime

if len(sys.argv)!=2:
    sys.exit('Usage: py install.py "D:\\Projects\\Command Center\\command-center"')
root=Path(sys.argv[1]).expanduser().resolve()
checks=['src/services/storage/schemas.js','src/services/backup.js','src/features/settings/sections/DataSettings.jsx']
for p in checks:
    if not (root/p).is_file(): sys.exit(f'Cannot find {p}. Is this the CCFS project root?')

def patch(rel, transform):
    p=root/rel; old=p.read_text(encoding='utf-8'); new=transform(old)
    if old==new:
        print('Already applied / unchanged:',rel);return
    backup=p.with_suffix(p.suffix+'.pre-maint361.bak')
    if not backup.exists(): shutil.copy2(p,backup)
    p.write_text(new,encoding='utf-8')
    print('Patched:',rel)

def schemas(text):
    start=text.find('export function normEvent(e) {')
    stop=text.find('\nexport function cleanList(',start)
    if start<0 or stop<0:raise ValueError('normEvent anchors not found')
    new='''export function normEvent(e) {
  if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isDateKey(e.date) || !isStr(e.type)) return null;
  const time = e.time === undefined || e.time === '' ? '' : /^([01]\\d|2[0-3]):[0-5]\\d$/.test(e.time) ? e.time : null;
  if (time === null) return null;
  // Keep Phase 2.3 recurrence/reminder data when importing, exporting or validating records.
  // Old events without these fields remain backward-compatible.
  const repeat = ['none', 'daily', 'weekly', 'monthly'].includes(e.repeat) ? e.repeat : 'none';
  const repeatUntil = e.repeatUntil == null || e.repeatUntil === '' ? ''
    : isDateKey(e.repeatUntil) && e.repeatUntil >= e.date ? e.repeatUntil : null;
  if (repeatUntil === null) return null;
  const allowedReminders = [0, 5, 10, 15, 30, 60, 1440];
  const reminder = e.reminder == null || e.reminder === '' ? null :
    allowedReminders.includes(e.reminder) ? e.reminder : null;
  if (e.reminder != null && e.reminder !== '' && reminder === null) return null;
  return {
    id: e.id, title: e.title, date: e.date, time, type: e.type,
    description: isStr(e.description) ? e.description : '',
    project: isStr(e.project) ? e.project : '',
    repeat, repeatUntil: repeat === 'none' ? '' : repeatUntil,
    reminder,
  };
}'''
    return text[:start]+new+text[stop:]

def backup(text):
    text=text.replace('from "./preferences";', 'from "./preferences.js";')
    line='import { cleanList, isObj, isStr, normEvent, normNote, normTask, normActivity, normTopology, normConfig , normMonitorDevice } from "./storage/schemas.js";'
    if line in text: text=text.replace(line,line.replace('normMonitorDevice }','normMonitorDevice, normWidget }'))
    elif 'normWidget' not in text: raise ValueError('backup schema import changed; inspect manually')
    needle='  { key: "cc-monitors", label: "Network Monitor inventory and history", kind: "list", clean: (r) => cleanList(r, normMonitorDevice) },'
    if needle in text and 'key: "cc-widgets"' not in text:
        text=text.replace(needle,needle+'\n  { key: "cc-widgets", label: "Widget Manager layout", kind: "list", clean: (r) => cleanList(r, normWidget) },')
    elif 'key: "cc-widgets"' not in text: raise ValueError('backup items anchor not found')
    return text

def settings(text):
    imp='import { useMemo, useRef, useState } from "react";'
    if imp not in text:raise ValueError('settings import not found')
    if 'useDataLayer' not in text: text=text.replace(imp,imp+'\nimport { useDataLayer } from "../../../hooks/useDataLayer.js";')
    f='export default function DataSettings() {'
    if f not in text:raise ValueError('DataSettings anchor not found')
    if 'const { backend: backupBackend }' not in text:
        text=text.replace(f,f+'\n  const { backend: backupBackend } = useDataLayer();\n  const repositoryBackupUnsupported = backupBackend === "indexeddb";')
    old='''  function exportNow() {
    setMessage({ type: "ok", text: `Downloaded ${downloadBackup()}.` });
  }'''
    new='''  function exportNow() {
    if (repositoryBackupUnsupported) {
      setMessage({ type: "error", text: "Backup lama hanya membaca LocalStorage. Beralih ke LocalStorage dengan migrasi yang aman sebelum menggunakan fitur ini; jangan menganggap file ekspor berisi data IndexedDB." });
      return;
    }
    try { setMessage({ type: "ok", text: `Downloaded ${downloadBackup()}.` }); }
    catch (error) { setMessage({ type: "error", text: `Backup gagal: ${error.message}` }); }
  }'''
    if old in text:text=text.replace(old,new)
    elif 'if (repositoryBackupUnsupported)' not in text:raise ValueError('exportNow anchor changed')
    at='''  function apply() {
    if (!plan || busy) return;'''
    replacement='''  function apply() {
    if (repositoryBackupUnsupported) {
      setMessage({ type: "error", text: "Import lama hanya menulis LocalStorage dan tidak memperbarui IndexedDB. Import diblokir agar data aktif tidak tertimpa atau menyesatkan." });
      return;
    }
    if (!plan || busy) return;'''
    if at in text:text=text.replace(at,replacement)
    elif 'Import lama hanya menulis' not in text:raise ValueError('apply anchor changed')
    old='''    try {
      if (backupFirst) downloadBackup();
    } catch {
      /* a failed safety download must not block the restore the user asked for */
    }
    const res = applyPlan(plan);'''
    new='''    try {
      if (backupFirst) downloadBackup();
    } catch (error) {
      setMessage({ type: "error", text: `Backup pengaman gagal; import dibatalkan: ${error.message}` });
      setBusy(false);
      return;
    }
    const res = applyPlan(plan);'''
    if old in text:text=text.replace(old,new)
    elif 'Backup pengaman gagal' not in text:raise ValueError('backupFirst anchor changed')
    old='''      <div className="data-card">
        <div>
          <h4>Export</h4>'''
    new='''      {repositoryBackupUnsupported && <div className="banner error" role="alert">
        Backup/import lama tidak mendukung backend IndexedDB yang aktif. Tombol ekspor dan impor dinonaktifkan demi mencegah backup tidak lengkap. Data yang sudah tersimpan tidak diubah.
      </div>}
      <div className="data-card">
        <div>
          <h4>Export</h4>'''
    if 'Backup/import lama tidak mendukung' not in text:
        if old in text: text=text.replace(old,new)
        else: raise ValueError('warning anchor changed')
    text=text.replace('onClick={exportNow}>','onClick={exportNow} disabled={repositoryBackupUnsupported}>')
    text=text.replace('onClick={() => fileInput.current?.click()}>','onClick={() => fileInput.current?.click()} disabled={repositoryBackupUnsupported}>')
    text=text.replace('disabled={busy || nothingToDo}>','disabled={repositoryBackupUnsupported || busy || nothingToDo}>')
    return text

try:
    proposed={}
    for rel,func in zip(checks,[schemas,backup,settings]):
        old=(root/rel).read_text(encoding='utf-8')
        proposed[rel]=(old,func(old))
except Exception as e:
    sys.exit('Compatibility check failed; no files changed: '+str(e))
for rel,(old,new) in proposed.items():
    if old == new:
        print('Already applied / unchanged:',rel)
        continue
    p=root/rel
    bak=p.with_suffix(p.suffix+'.pre-maint361.bak')
    if not bak.exists(): shutil.copy2(p,bak)
    p.write_text(new,encoding='utf-8')
    print('Patched:',rel)

src=Path(__file__).parent/'src/services/storage/__tests__/maintenance361.test.js'
dst=root/'src/services/storage/__tests__/maintenance361.test.js';dst.parent.mkdir(parents=True,exist_ok=True)
if not dst.exists():shutil.copy2(src,dst);print('Added tests:',dst.relative_to(root))
else:print('Tests already exist:',dst.relative_to(root))
print('Maintenance 3.6.1 patch applied. Run npm test and npm run build. Browser data has NOT been modified.')
