"""Conservative installer for CCFS Maintenance 3.6.3.
Validates all patch anchors before touching any target file. Never modifies user data.
"""
from pathlib import Path
import sys, shutil
ROOT = Path(__file__).resolve().parent

def replace_once(data, old, new, name):
    if new in data:
        return data
    if data.count(old) != 1:
        raise RuntimeError(f'{name}: expected one matching code block; found {data.count(old)}. Not modified.')
    return data.replace(old, new, 1)

def patch_agent(s):
    s=replace_once(s,
        "if(timedOut && !stdout.trim())return {error:'Local ping process timed out.'};",
        "if(timedOut)return {error:'Local ping process timed out.'};",
        'agent timeout')
    s=replace_once(s,
        "if(!replies && exitCode===null && !stdout.trim())return {error:'Ping process could not complete.'};",
        "if(!replies && exitCode===null && !stdout.trim())return {error:'Ping process could not complete.'};\n  if(!replies && !/request timed out|destination (host|net) unreachable|general failure|100% (packet )?loss|100% loss|0 received|received = 0/i.test(stdout))return {error:'Ping output could not be parsed; no status inferred.'};",
        'agent failed output')
    return s

def patch_page(s):
    s=replace_once(s,
        "import './network-monitor.css';",
        "import { historySummary, monitorCsv } from './monitorReliability.js';\nimport './network-monitor.css';",
        'import monitor helper')
    s=replace_once(s,
        "  const [notice,setNotice] = useState('');",
        "  const [notice,setNotice] = useState('');\n  const [agentError,setAgentError] = useState('');",
        'error state')
    s=replace_once(s,
        "      setAgent({ connected:true, allowedIPv4:response.allowedIPv4 });\n    } catch { setAgent({ connected:false, allowedIPv4:[] }); }",
        "      setAgent({ connected:true, allowedIPv4:response.allowedIPv4 });setAgentError('');\n    } catch (error) { setAgent({ connected:false, allowedIPv4:[] });setAgentError(error?.message || 'Local agent unavailable'); }",
        'health errors')
    s=replace_once(s,
        "  useEffect(()=>{ refreshAgent(); const timer=setInterval(()=>{refreshAgent()},20000);return()=>clearInterval(timer); },[refreshAgent]);",
        "  useEffect(()=>{ refreshAgent(); const timer=setInterval(()=>{refreshAgent()},20000);\n    const whenVisible=()=>{if(document.visibilityState==='visible') refreshAgent();};\n    document.addEventListener('visibilitychange',whenVisible);\n    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',whenVisible);}; },[refreshAgent]);",
        'tab visibility refresh')
    s=replace_once(s,
        "    {repo.saveError&&<p className=\"nm-message nm-error\"",
        "    {agentError&&<p className=\"nm-message nm-error\" role=\"alert\">Agent: {agentError}. Riwayat lama tetap tersedia dan bukan status live.</p>}\n    {repo.saveError&&<p className=\"nm-message nm-error\"",
        'agent offline banner')
    s=replace_once(s,
        "  function deleteDevice(item){",
        "  function downloadHistory(device){\n    const content=monitorCsv(device);const blob=new Blob([content],{type:'text/csv;charset=utf-8'});\n    const url=URL.createObjectURL(blob);const anchor=document.createElement('a');\n    anchor.href=url;anchor.download='ccfs-monitor-'+device.address.replace(/[^0-9.]/g,'_')+'.csv';\n    document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);\n  }\n  function deleteDevice(item){",
        'export history action')
    s=replace_once(s,
        "          <h3>Latency history</h3><LatencyChart history={selected.history}/>",
        "          <div className=\"nm-reliability\">{(()=>{const summary=historySummary(selected.history);return <><span>Last {summary.samples} checks · responding {summary.responding}</span><span>Mean RTT: {summary.averageRttMs===null?'—':summary.averageRttMs+' ms'}</span><span>Mean loss: {summary.averageLossPct===null?'—':summary.averageLossPct+'%'}</span></>;})()}</div>\n          <h3>Latency history</h3><LatencyChart history={selected.history}/>",
        'summary display')
    s=replace_once(s,
        "          <h3>Observation history</h3>",
        "          <div className=\"nm-panel-head\"><h3>Observation history</h3><button type=\"button\" className=\"secondary-button\" disabled={!selected.history.length} onClick={()=>downloadHistory(selected)}>Export CSV</button></div>",
        'CSV action')
    return s

def patch_css(s):
    addition = "\n/* Maintenance 3.6.3: real sample summary */\n.nm-reliability{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;padding:12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-soft)}\n.nm-reliability span{font-size:12px;color:var(--muted)}\n"
    if '/* Maintenance 3.6.3: real sample summary */' in s: return s
    if '.nm-history-row' not in s: raise RuntimeError('Unexpected monitor stylesheet')
    return s + addition

def main():
    if len(sys.argv)!=2: raise SystemExit('Usage: py install.py "D:\\Projects\\Command Center\\command-center"')
    project=Path(sys.argv[1]).expanduser().resolve()
    if not (project/'package.json').is_file(): raise SystemExit('Not a CCFS project: package.json not found')
    pages={
      'agent/agentUtils.mjs':patch_agent,
      'src/features/engineering/monitor/NetworkMonitorPage.jsx':patch_page,
      'src/features/engineering/monitor/network-monitor.css':patch_css,
    }
    prepared={}
    try:
      for name,func in pages.items():
        target=project/name
        if not target.is_file():raise RuntimeError(f'Missing {name}')
        current=target.read_text(encoding='utf-8')
        prepared[target]=(current,func(current))
    except Exception as e:
      raise SystemExit(f'Preflight failed; no changes made: {e}')
    assets=[
      'src/features/engineering/monitor/monitorReliability.js',
      'src/features/engineering/monitor/__tests__/monitorReliability.test.js',
      'agent/__tests__/agentReliability.test.mjs',
    ]
    for asset in assets:
      if not (ROOT/asset).is_file():raise SystemExit(f'Package missing {asset}; no changes made.')
    changed=[]
    try:
      for target,(old,new) in prepared.items():
        if old!=new:
          backup=target.with_name(target.name+'.pre-maint363.bak')
          if not backup.exists():backup.write_text(old,encoding='utf-8')
          target.write_text(new,encoding='utf-8');changed.append(target)
      for asset in assets:
        dest=project/asset;dest.parent.mkdir(parents=True,exist_ok=True)
        if dest.exists() and dest.read_bytes()!=(ROOT/asset).read_bytes():
          backup=dest.with_name(dest.name+'.pre-maint363.bak')
          if not backup.exists():shutil.copy2(dest,backup)
        shutil.copy2(ROOT/asset,dest)
    except Exception:
      for target in changed:target.write_text(prepared[target][0],encoding='utf-8')
      raise
    print('Maintenance 3.6.3 installed. Restart Vite + local agent; run npm test, npm run build.')
if __name__=='__main__':main()
