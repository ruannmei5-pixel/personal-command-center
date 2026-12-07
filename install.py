#!/usr/bin/env python3
"""CCFS Phase 7.3.1 fail-closed update: preflight, SHA-verified payload, atomic writes, rollback."""
from pathlib import Path
import argparse, hashlib, json, os, sys, tempfile, datetime as dt

HERE=Path(__file__).resolve().parent
PAYLOAD=HERE/'payload'
CHANGES={
 'src/features/engineering/monitor/NetworkMonitorPage.jsx':[
  ("import NetworkInsightsPanel from './NetworkInsightsPanel.jsx'; // CCFS_PHASE_7_3_NETWORK_INSIGHTS", """import NetworkInsightsPanel from './NetworkInsightsPanel.jsx'; // CCFS_PHASE_7_3_NETWORK_INSIGHTS
import {normalizeSample} from './monitorModel.js';
import HostTelemetryPanel from './HostTelemetryPanel.jsx';
import DeepDiagnosticsPanel from './DeepDiagnosticsPanel.jsx';
import {DEEP_TEST_WINDOW_MS,runDeepTest} from './deepTest.mjs';
import './network-cyber.css'; // CCFS_PHASE_7_3_1_CYBER_CONSOLE"""),
  ("cache: 'no-store', signal: AbortSignal.timeout(9500),", "cache: 'no-store', signal: options.signal ? AbortSignal.any([options.signal,AbortSignal.timeout(9500)]) : AbortSignal.timeout(9500),"),
  ("  const [now,setNow] = useState(() => Date.now());", """  const [now,setNow] = useState(() => Date.now());
  const [deepRunning,setDeepRunning]=useState(false);
  const [deepState,setDeepState]=useState(null);
  const deepAbort=useRef(null);
  useEffect(()=>()=>deepAbort.current?.abort(),[]);"""),
  ("  if(repo.status==='loading')return <main className=\"page-content nm-page\">", """  function cancelDeepCheck(){deepAbort.current?.abort();}
  async function runDeepCheck(device) {
    if(busy.current||!device||!agent.connected||!agent.allowedIPv4.includes(device.address))return;
    busy.current=true;setChecking('deep');setDeepRunning(true);setNotice('');
    const controller=new AbortController();deepAbort.current=controller;
    const began=Date.now();
    setDeepState({status:'running',attempt:0,phase:'Preparing',percent:0,elapsedMs:0,events:[],result:null});
    const ticker=setInterval(()=>setDeepState(prev=>prev?.status==='running'?{
      ...prev,elapsedMs:Date.now()-began,percent:Math.min(99,Math.floor((Date.now()-began)/DEEP_TEST_WINDOW_MS*100))
    }:prev),200);
    try {
      const result=await runDeepTest({address:device.address,signal:controller.signal,
        probe:async(address,signal)=>{
          const reading=await requestAgent('/probe',{method:'POST',body:JSON.stringify({address}),signal});
          if(reading.address!==address)throw new Error('Agent mengembalikan alamat berbeda.');
          const sample=normalizeSample({...reading,source:'local-agent'});
          if(!sample)throw new Error('Pengukuran agent tidak valid.');
          if(!signal.aborted)repo.setItems(old=>old.map(d=>d.id===device.id&&d.address===address?addObservation(d,reading):d));
          return sample;
        },
        onAttempt:index=>setDeepState(prev=>({...prev,attempt:index,phase:`ICMP ${index}/3`,events:[...prev.events,{kind:'info',text:`Probe ${index}/3 dikirim melalui agent lokal.`}].slice(-8)})),
        onSample:(sample,index)=>setDeepState(prev=>({...prev,events:[...prev.events,{kind:'success',text:`Probe ${index}: ${sample.replies}/3 balasan, loss ${sample.packetLossPct}%${sample.latencyMs!==null?`, RTT ${sample.latencyMs} ms`:''}.`}].slice(-8)})),
        onFailure:(message,index)=>setDeepState(prev=>({...prev,events:[...prev.events,{kind:'error',text:`Probe ${index} gagal: ${message}`}].slice(-8)})),
      });
      setDeepState(prev=>({...prev,status:'completed',percent:100,phase:'Completed',elapsedMs:result.durationMs,result,
        events:[...prev.events,{kind:result.status==='completed'?'success':'info',text:`Sesi selesai: ${result.measured}/${result.attempts} pengukuran valid. RX/TX dicatat terpisah dari adapter host.`}].slice(-8)}));
      setNotice('Deep Test selesai. Periksa hasil ICMP dan status penyimpanan di repository.');
    } catch(error) {
      if(controller.signal.aborted||error?.name==='AbortError'){
        setDeepState(prev=>({...prev,status:'cancelled',phase:'Cancelled',events:[...prev.events,{kind:'info',text:'Dibatalkan. Sampel valid yang sudah diterima tetap berada di riwayat.'}].slice(-8)}));
      } else {
        setDeepState(prev=>({...prev,status:'error',phase:'Error',events:[...prev.events,{kind:'error',text:String(error?.message||'Deep Test failed').slice(0,160)}].slice(-8)}));
      }
    } finally {
      clearInterval(ticker);if(deepAbort.current===controller)deepAbort.current=null;
      busy.current=false;setChecking(null);setDeepRunning(false);setNow(Date.now());
    }
  }
  if(repo.status==='loading')return <main className="page-content nm-page">"""),
  ("    <NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/>", """    <HostTelemetryPanel agentConnected={agent.connected}/>
    <DeepDiagnosticsPanel device={selected} agent={agent} running={deepRunning} onStart={runDeepCheck} onCancel={cancelDeepCheck} session={deepState}/>
    <NetworkInsightsPanel devices={repo.items} agent={agent} now={now}/>"""),
  ('ENGINEERING · PHASE 3.5','NETWORK OPERATIONS · PHASE 7.3.1'),
  ('Device inventory, actual ICMP observations, latency, packet loss, and saved history. No fabricated live status.', 'Real ICMP diagnostics, host adapter telemetry, and historical insights. All values are measured, never simulated.'),
 ],
 'agent/monitor-agent.mjs':[
  ("import { isPrivateOrLoopbackIPv4, normalizeAllowlist, runPing } from './agentUtils.mjs';", "import { isPrivateOrLoopbackIPv4, normalizeAllowlist, runPing } from './agentUtils.mjs';\nimport { readHostTelemetry } from './hostTelemetry.mjs'; // CCFS_PHASE_7_3_1_HOST_COUNTERS"),
  ("    if(req.method==='POST' && req.url==='/api/monitor/probe'){", """    if(req.method==='GET' && req.url==='/api/monitor/telemetry'){
      // Windows PC adapters only. This does not read counters from the approved remote device.
      json(res,200,await readHostTelemetry());return;
    }
    if(req.method==='POST' && req.url==='/api/monitor/probe'){"""),
 ]
}
MARKERS={'src/features/engineering/monitor/NetworkMonitorPage.jsx':'CCFS_PHASE_7_3_1_CYBER_CONSOLE','agent/monitor-agent.mjs':'CCFS_PHASE_7_3_1_HOST_COUNTERS'}
NEW=[
 'src/features/engineering/monitor/deepTest.mjs',
 'src/features/engineering/monitor/hostTelemetryRates.mjs',
 'src/features/engineering/monitor/HostTelemetryPanel.jsx',
 'src/features/engineering/monitor/DeepDiagnosticsPanel.jsx',
 'src/features/engineering/monitor/network-cyber.css',
 'agent/hostTelemetry.mjs',
 'checks/phase7_3_1/cyberNetwork.spec.mjs',
 'docs/phase7/PHASE_7_3_1_CYBER_MONITOR.md'
]
ALLOWED=set(CHANGES)|set(NEW)
class Blocked(Exception):pass

def sha(raw):return hashlib.sha256(raw).hexdigest()
def path_for(root,rel):
    if rel not in ALLOWED:raise Blocked('Unapproved target path: '+rel)
    target=root/rel
    if target.is_symlink() or not target.parent.resolve().is_relative_to(root):raise Blocked('Unsafe symlink/path: '+rel)
    return target

def project_root(value):
    root=Path(value).resolve()
    if root==HERE or root in HERE.parents or HERE in root.parents:raise Blocked('Extract installer outside the CCFS project, not under its directory.')
    try:
        pkg=json.loads((root/'package.json').read_text(encoding='utf-8'))
        backend=json.loads((root/'backend/package.json').read_text(encoding='utf-8'))
    except (OSError,ValueError) as err:raise Blocked('Invalid CCFS manifests: '+str(err))
    if pkg.get('name')!='command-center' or backend.get('name')!='ccfs-sync-backend':raise Blocked('Project is not recognized CCFS')
    if not (root/'src/features/engineering/monitor/NetworkInsightsPanel.jsx').is_file():raise Blocked('Phase 7.3 is not fully installed (NetworkInsightsPanel.jsx missing). Apply preceding integration repair.')
    return root

def verify_payload():
    try:checks=json.loads((HERE/'payload-sha256.json').read_text(encoding='utf-8'))
    except (OSError,ValueError):raise Blocked('Payload checksum manifest missing or invalid')
    if not isinstance(checks,dict) or set(checks)!=set(NEW):raise Blocked('Payload manifest does not match installer file list')
    for rel in NEW:
        p=PAYLOAD/rel
        if not p.is_file() or sha(p.read_bytes())!=checks[rel]:raise Blocked('Missing/tampered payload: '+rel)

def patched(raw,rel):
    try:s=raw.decode('utf-8-sig')
    except UnicodeDecodeError:raise Blocked('Non-UTF8 source: '+rel)
    if '\0' in s:raise Blocked('Binary source: '+rel)
    marker=MARKERS[rel]
    if marker in s:
        if s.count(marker)!=1 or any(s.count(new)!=1 for old,new in CHANGES[rel]):raise Blocked('Partial/custom Phase 7.3.1 patch detected: '+rel)
        return raw,True
    normalized=s.replace('\r\n','\n')
    for old,new in CHANGES[rel]:
        if normalized.count(old)!=1:raise Blocked('Unexpected source anchor in '+rel+': '+old[:90])
        normalized=normalized.replace(old,new,1)
    if b'\r\n' in raw:normalized=normalized.replace('\n','\r\n')
    return normalized.encode('utf-8-sig' if raw.startswith(b'\xef\xbb\xbf') else 'utf-8'),False

def plan(root):
    verify_payload();updates={};states={}
    for rel in CHANGES:
        target=path_for(root,rel)
        if not target.is_file():raise Blocked('Missing CCFS component: '+rel)
        old=target.read_bytes();updated,already=patched(old,rel)
        states[rel]='already installed' if already else 'update planned'
        if old!=updated:updates[rel]=updated
    for rel in NEW:
        src=PAYLOAD/rel;target=path_for(root,rel);data=src.read_bytes()
        if target.exists():
            if not target.is_file() or target.read_bytes()!=data:raise Blocked('Existing file differs; do not overwrite user changes: '+rel)
        else:updates[rel]=data
    for rel in CHANGES:
        if states[rel]=='already installed' and any(not path_for(root,sub).is_file() for sub in NEW):
            raise Blocked('Partial install found. Repair manually before retrying.')
    return updates,states

def atomic(target,content):
    target.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.ccfs-phase731-',dir=target.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(content);f.flush();os.fsync(f.fileno())
        os.replace(tmp,target)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def install(root,check):
    updates,states=plan(root)
    print('Compatibility:',json.dumps(states,ensure_ascii=False));print('Files pending:',len(updates))
    if check:
        for rel in updates:print('  +/modify',rel)
        print('CHECK OK — no files changed');return
    if not updates:print('INSTALL OK — already applied');return
    backup=root/'.ccfs-backups'/('phase7-3-1-cyber-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir(parents=True,exist_ok=False)
    records=[];written=[]
    try:
        for rel,content in updates.items():
            target=path_for(root,rel);old=target.read_bytes() if target.exists() else None
            records.append({'path':rel,'existed':old is not None,'before':sha(old) if old is not None else None,'after':sha(content)})
            if old is not None:
                orig=backup/'originals'/rel;orig.parent.mkdir(parents=True,exist_ok=True);orig.write_bytes(old)
        (backup/'manifest.json').write_text(json.dumps({'phase':'7.3.1','records':records},indent=2),encoding='utf-8')
        for rel,content in updates.items():atomic(path_for(root,rel),content);written.append(rel)
    except Exception:
        for rel in reversed(written):
            rec=next(x for x in records if x['path']==rel)
            if rec['existed']:atomic(root/rel,(backup/'originals'/rel).read_bytes())
            else:(root/rel).unlink(missing_ok=True)
        raise
    print('INSTALL OK');print('Backup:',backup)
    print('IMPORTANT: restart npm run monitor:agent for real Windows host RX/TX counters.')

def rollback(root,dirname):
    backup=Path(dirname).resolve();base=(root/'.ccfs-backups').resolve()
    if backup.parent!=base:raise Blocked('Rollback directory must be inside project .ccfs-backups')
    try:manifest=json.loads((backup/'manifest.json').read_text(encoding='utf-8'))
    except (OSError,ValueError):raise Blocked('Backup manifest invalid')
    if manifest.get('phase')!='7.3.1' or not isinstance(manifest.get('records'),list):raise Blocked('Wrong backup version')
    records=manifest['records']
    if len({r.get('path') for r in records})!=len(records):raise Blocked('Duplicate rollback record')
    for rec in records:
        rel=rec.get('path');target=path_for(root,rel)
        if not target.is_file() or sha(target.read_bytes())!=rec.get('after'):raise Blocked('Rollback refused: file changed after installation: '+rel)
        if rec.get('existed'):
            original=backup/'originals'/rel
            if not original.is_file() or sha(original.read_bytes())!=rec.get('before'):raise Blocked('Backup altered: '+rel)
    for rec in reversed(records):
        target=path_for(root,rec['path'])
        if rec.get('existed'):atomic(target,(backup/'originals'/rec['path']).read_bytes())
        else:target.unlink()
    print('ROLLBACK OK — originals restored; backup retained')

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('project');ap.add_argument('--check',action='store_true');ap.add_argument('--rollback',metavar='BACKUP_DIR')
    args=ap.parse_args()
    try:
        root=project_root(args.project)
        if args.rollback:rollback(root,args.rollback)
        else:install(root,args.check)
    except (Blocked,OSError,ValueError,KeyError) as err:print('INSTALL BLOCKED:',err);sys.exit(2)
