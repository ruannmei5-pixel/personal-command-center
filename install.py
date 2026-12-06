from pathlib import Path
import argparse, re, shutil, sys, datetime

ROOTS = {
 'ipv4': 'src/features/engineering/calculators/ipv4.js',
 'simulation': 'src/features/engineering/topology/simulation.js',
 'schemas': 'src/services/storage/schemas.js',
 'backup': 'src/services/backup.js',
 'toolkit': 'src/features/engineering/NetworkToolkitPage.jsx',
}

def substitute_once(text, pattern, replacement, file):
    new, count = re.subn(pattern, lambda _m: replacement, text, count=1, flags=re.S)
    if count != 1:
        raise ValueError(f'{file}: kode acuan tidak ditemukan; tidak ada file yang diubah. Kirim isi file lokal untuk pemeriksaan.')
    return new

def fix_ipv4(s):
    if 'const kind = String(r.kind ??' in s:
        return s
    old = '''    // Conventional LAN subnetting: reserve network and broadcast for /30 or wider.
    const prefix = hosts === 1 ? 32 : hosts === 2 ? 31 : 32 - Math.ceil(Math.log2(hosts + 2));
    return { name: String(r.name || `LAN ${i+1}`), hosts, prefix, index: i };'''
    new = '''    // LAN counts usable host addresses; reserve network/broadcast.
    // /31 is only selected explicitly for a two-endpoint point-to-point link.
    const kind = String(r.kind ?? 'lan').trim().toLowerCase();
    if (!['lan', 'ptp'].includes(kind)) throw new Error(`Jenis subnet pada baris ${i+1} harus LAN atau PTP.`);
    if (kind === 'ptp' && hosts !== 2) throw new Error(`PTP pada baris ${i+1} membutuhkan tepat 2 endpoint.`);
    const prefix = kind === 'ptp' ? 31 : 32 - Math.ceil(Math.log2(hosts + 2));
    return { name: String(r.name || `LAN ${i+1}`), hosts, kind, prefix, index: i };'''
    if old not in s: raise ValueError('ipv4.js: pola VLSM lama tidak ditemukan')
    return s.replace(old, new, 1)

def fix_sim(s):
    if 'function isDiagramCableUp(' in s:
        return s
    helper = '''// Only checks diagram cable state (not VLAN/IP/routing or real network traffic).
function isDiagramCableUp(doc, link) {
  const from = doc.nodes.find(n => n.id === link.from);
  const to = doc.nodes.find(n => n.id === link.to);
  return !!from && !!to &&
    from.interfaces?.[link.sourceInterface]?.enabled !== false &&
    to.interfaces?.[link.targetInterface]?.enabled !== false;
}
'''
    anchor='export function pathBetween(doc,sourceId,targetId){'
    if anchor not in s: raise ValueError('simulation.js: pathBetween tidak ditemukan')
    s=s.replace(anchor,helper+anchor,1)
    old='for(const e of doc.links){const next=e.from===last?e.to:e.to===last?e.from:null;'
    if old not in s: raise ValueError('simulation.js: loop kabel tidak dikenali')
    s=s.replace(old, 'for(const e of doc.links){if(!isDiagramCableUp(doc,e))continue;const next=e.from===last?e.to:e.to===last?e.from:null;',1)
    oldmsg='message:`Diagram path found: ${route.map(id=>doc.nodes.find(n=>n.id===id)?.name||id).join(\' → \')}`'
    if oldmsg not in s: raise ValueError('simulation.js: pesan diagram tidak dikenali')
    s=s.replace(oldmsg,'message:`Diagram path found (NOT ICMP): ${route.map(id=>doc.nodes.find(n=>n.id===id)?.name||id).join(\' → \')}`',1)
    return s

def fix_schemas(s):
    if 'const description = isStr(e.description)' in s:
        return s
    start=s.find('export function normEvent(e) {')
    end=s.find('export function cleanList(',start)
    if start<0 or end<0: raise ValueError('schemas.js: normEvent/cleanList tidak ditemukan')
    new='''export function normEvent(e) {
  if (!isObj(e) || !isStr(e.id) || !isStr(e.title) || !isDateKey(e.date) || !isStr(e.type)) return null;
  const time = e.time === undefined || e.time === '' ? '' : /^([01]\\d|2[0-3]):[0-5]\\d$/.test(e.time) ? e.time : null;
  if (time === null) return null;
  const description = isStr(e.description) ? e.description : '';
  const project = isStr(e.project) ? e.project : '';
  const repeat = e.repeat === undefined ? 'none' : e.repeat;
  if (!['none', 'daily', 'weekly', 'monthly'].includes(repeat)) return null;
  const repeatUntil = e.repeatUntil === undefined || e.repeatUntil === '' ? '' : isDateKey(e.repeatUntil) && e.repeatUntil >= e.date ? e.repeatUntil : null;
  if (repeatUntil === null) return null;
  const reminder = e.reminder === undefined || e.reminder === '' || e.reminder === null ? null : e.reminder;
  if (reminder !== null && ![0, 5, 10, 15, 30, 60, 1440].includes(reminder)) return null;
  return { id: e.id, title: e.title, date: e.date, time, type: e.type,
    description, project, repeat, repeatUntil, reminder };
}
'''
    return s[:start]+new+s[end:]

def fix_backup(s):
    if 'normWidget' not in s.split('export const BACKUP_ITEMS')[0]:
        line=next((line for line in s.splitlines(keepends=True) if 'from "./storage/schemas.js"' in line),None)
        if not line: raise ValueError('backup.js: import schemas tidak ditemukan')
        s=s.replace('normMonitorDevice } from "./storage/schemas.js"', 'normMonitorDevice, normWidget } from "./storage/schemas.js"',1)
    if '{ key: "cc-widgets",' not in s:
        anchor='export const BACKUP_ITEMS = [\n'
        if anchor not in s: raise ValueError('backup.js: BACKUP_ITEMS tidak ditemukan')
        s=s.replace(anchor,anchor+'  { key: "cc-widgets", label: "Dashboard widget layout", kind: "list", clean: (r) => cleanList(r, normWidget) },\n',1)
    return s

def fix_toolkit(s):
    # Optional enhancement only for older UI. Do not alter custom/previously updated forms.
    old="return {name:parts[0]?.trim(),hosts:parts[1]?.trim()}"
    if old in s:
        s=s.replace(old,"return {name:parts[0]?.trim(),hosts:parts[1]?.trim(),kind:parts[2]?.trim()||'lan'}",1)
    s=s.replace('Untuk 2 host, /31 dipakai sebagai link point-to-point; tidak untuk LAN broadcast tradisional.', 'Untuk LAN 2 host gunakan /30. /31 hanya untuk PTP eksplisit (format: Nama,2,PTP).',1)
    s=s.replace('Requests — satu per baris: Nama,host','Requests — Nama,host,LAN|PTP',1)
    return s

FIXES={'ipv4':fix_ipv4,'simulation':fix_sim,'schemas':fix_schemas,'backup':fix_backup,'toolkit':fix_toolkit}

def main():
    ap=argparse.ArgumentParser(description='CCFS 3.6.5 corrective core hotfix')
    ap.add_argument('project',help='Folder proyek command-center')
    ap.add_argument('--check',action='store_true',help='Periksa kesesuaian tanpa mengubah file')
    args=ap.parse_args()
    base=Path(args.project).expanduser().resolve()
    if not (base/'package.json').is_file():
        sys.exit('ERROR: lokasi proyek tidak valid (package.json tidak ditemukan).')
    changes=[]
    try:
        for key,rel in ROOTS.items():
            path=base/rel
            if not path.is_file():
                if key=='toolkit': continue
                raise ValueError(f'File wajib tidak ditemukan: {rel}')
            original=path.read_text(encoding='utf-8-sig')
            modified=FIXES[key](original)
            if modified != original: changes.append((path,original,modified))
    except Exception as e:
        sys.exit(f'ERROR: {e}\nSemua pemeriksaan dilakukan sebelum penulisan; tidak ada perubahan.')
    if args.check:
        print(f'CHECK OK: {len(changes)} file perlu diperbaiki. Tidak ada file diubah.')
        return
    stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    backupdir=base/f'ccfs-hotfix-365-backup-{stamp}'
    try:
        if changes: backupdir.mkdir()
        for path, original, _ in changes:
            dest=backupdir/path.relative_to(base)
            dest.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(path,dest)
        for path,_,modified in changes:
            temp=path.with_name(path.name+'.ccfs-temp')
            temp.write_text(modified,encoding='utf-8',newline='\n')
            temp.replace(path)
            print('[PATCH]',path.relative_to(base))
        if not changes: print('Tidak ada perubahan; hotfix sudah terpasang.')
        else: print('Backup source code:',backupdir)
    except Exception as e:
        print('ERROR saat menulis file:',e)
        if changes:
            for path,_,_ in changes:
                dest=backupdir/path.relative_to(base)
                if dest.is_file():shutil.copy2(dest,path)
            print('File berhasil dikembalikan dari backup jika tersedia.')
        sys.exit(1)
    print('Selanjutnya jalankan: npm test && npm run lint && npm run build')

if __name__=='__main__':main()
