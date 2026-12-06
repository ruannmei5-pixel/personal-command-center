#!/usr/bin/env python3
# Maintenance 3.6.2 installer: fail closed, backup, idempotent.
from pathlib import Path
import sys, shutil, re

FILES = {
 'src/features/engineering/calculators/ipv4.js': 'ipv4',
 'src/features/engineering/NetworkToolkitPage.jsx': 'ui',
 'src/features/engineering/topology/simulation.js': 'sim',
 'src/features/engineering/topology/terminalModel.js': 'terminal',
}

def patch_ipv4(s):
    old = '''    // Conventional LAN subnetting: reserve network and broadcast for /30 or wider.
    const prefix = hosts === 1 ? 32 : hosts === 2 ? 31 : 32 - Math.ceil(Math.log2(hosts + 2));
    return { name: String(r.name || `LAN ${i+1}`), hosts, prefix, index: i };'''
    new = '''    // LAN allocates network/broadcast (/30 minimum); /31 requires explicit PTP mode.
    const kind = String(r.kind ?? 'lan').trim().toLowerCase();
    if (!['lan', 'ptp'].includes(kind)) throw new Error(`Jenis subnet baris ${i+1}: gunakan LAN atau PTP.`);
    if (kind === 'ptp' && hosts !== 2) throw new Error(`PTP baris ${i+1} harus membutuhkan tepat 2 endpoint.`);
    const prefix = kind === 'ptp' ? 31 : 32 - Math.ceil(Math.log2(Math.max(4, hosts + 2)));
    return { name: String(r.name || `LAN ${i+1}`), hosts, kind, prefix, index: i };'''
    if new in s: return s
    if old not in s: raise RuntimeError('VLSM structure changed; refusing to overwrite ipv4.js')
    return s.replace(old,new,1)

def patch_ui(s):
    old = "const parts=line.split(',');return {name:parts[0]?.trim(),hosts:parts[1]?.trim()}"
    new = "const parts=line.split(',');return {name:parts[0]?.trim(),hosts:parts[1]?.trim(),kind:(parts[2]||'LAN').trim().toLowerCase()}"
    oldhint = 'Urutkan subnet berdasarkan kebutuhan host dari terbesar. Untuk 2 host, /31 dipakai sebagai link point-to-point; tidak untuk LAN broadcast tradisional.'
    newhint = 'Format: Nama,host,jenis. Jenis LAN memakai minimal /30; PTP memakai /31 untuk 2 endpoint. Urutkan otomatis dari kebutuhan alamat terbesar.'
    oldlabel = 'Requests — satu per baris: Nama,host'
    newlabel = 'Requests — satu per baris: Nama,host,LAN|PTP'
    oldsample = "useState('LAN A,60\\nLAN B,30\\nLAN C,12')"
    newsample = "useState('LAN A,60,LAN\\nLAN B,30,LAN\\nLink R1-R2,2,PTP')"
    # oldsample in JSX source is literal escaped? actual JS contains \n as two chars in source
    if new in s and newhint in s: return s
    for a,b in [(old,new),(oldhint,newhint),(oldlabel,newlabel),(oldsample,newsample)]:
        if a not in s: raise RuntimeError(f'NetworkToolkitPage unexpected structure ({a[:30]})')
        s=s.replace(a,b,1)
    return s

def patch_terminal(s):
    old="'This is NOT ICMP. VLAN, IP routing, firewall, link state and latency are NOT simulated.'"
    new="'This is NOT ICMP. Interface DOWN is checked; VLAN, routing, firewall and latency are NOT simulated.'"
    if new in s: return s
    if old not in s: raise RuntimeError('Terminal command messages changed; abort')
    return s.replace(old,new,1)

def install(root):
    if not (root/'package.json').exists(): raise RuntimeError('Project root has no package.json')
    base=Path(__file__).resolve().parent
    patches={'ipv4':patch_ipv4,'ui':patch_ui,'sim':lambda _: (base/'simulation.js').read_text(encoding='utf-8'), 'terminal':patch_terminal}
    plan=[]
    for rel,kind in FILES.items():
        path=root/rel
        if not path.is_file(): raise RuntimeError(f'Missing {rel}; nothing changed')
        current=path.read_text(encoding='utf-8')
        updated=patches[kind](current)
        plan.append((path,current,updated))
    for path,current,updated in plan:
        if current==updated: print('Already current:',path.relative_to(root));continue
        backup=path.with_name(path.name+'.pre-maint362.bak')
        if not backup.exists(): shutil.copy2(path,backup)
        path.write_text(updated,encoding='utf-8')
        print('Updated:',path.relative_to(root))
    tests=base/'engineeringAccuracy.test.js'
    target=root/'src/features/engineering/__tests__/engineeringAccuracy.test.js'
    if not target.exists() or target.read_text(encoding='utf-8')!=tests.read_text(encoding='utf-8'):
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(tests,target)
        print('Tests installed:',target.relative_to(root))
    print('Maintenance 3.6.2 ready. Run npm test, npm run lint, npm run build.')

if __name__=='__main__':
    if len(sys.argv)!=2: sys.exit('Usage: py install.py "D:\\Projects\\Command Center\\command-center"')
    try: install(Path(sys.argv[1]).expanduser().resolve())
    except Exception as e: sys.exit(f'INSTALLER STOPPED (no patches applied if validation failed): {e}')
