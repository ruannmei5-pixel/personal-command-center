import { useMemo, useState } from 'react';
import {
  ArrowLeft, Braces, Binary, Link2, ShieldCheck, ScanSearch,
  FileText, Fingerprint, Clock3, Palette, Ruler, Copy, AlertTriangle,
  Download, Search, RotateCcw,
} from 'lucide-react';
import MarkdownPreview from '../../notes/MarkdownPreview.jsx';
import { jsonFormat, base64Encode, base64Decode, urlEncode, urlDecode, decodeJwt, shaDigest } from './models/encoding.js';
import { regexMatches } from './models/regex.js';
import { UNIT_OPTIONS, convertUnits, hexToRgb, rgbToHex, luminance, parseTimestamp } from './models/converters.js';
import './developer-tools.css';

const TOOLS = [
  {id:'json',name:'JSON Formatter',description:'Validasi, rapikan, dan minify JSON.',icon:Braces,group:'Data'},
  {id:'base64',name:'Base64 Encoder / Decoder',description:'Konversi teks UTF-8 dan Base64.',icon:Binary,group:'Encoding'},
  {id:'url',name:'URL Encoder / Decoder',description:'Encode / decode URL component.',icon:Link2,group:'Encoding'},
  {id:'jwt',name:'JWT Decoder',description:'Baca header dan payload JWT secara lokal.',icon:ShieldCheck,group:'Security'},
  {id:'regex',name:'Regex Tester',description:'Cari pola regex dengan flags dan batas input.',icon:ScanSearch,group:'Text'},
  {id:'markdown',name:'Markdown Editor',description:'Editor dengan preview aman dan ekspor .md.',icon:FileText,group:'Writing'},
  {id:'hash',name:'Hash Generator',description:'SHA-256 / SHA-384 / SHA-512 dengan Web Crypto.',icon:Fingerprint,group:'Security'},
  {id:'timestamp',name:'Timestamp Converter',description:'Unix seconds, milliseconds, ISO, dan waktu lokal.',icon:Clock3,group:'Converter'},
  {id:'color',name:'Color Picker',description:'HEX, RGB, luminance dan preview warna.',icon:Palette,group:'Design'},
  {id:'units',name:'Unit Converter',description:'Panjang, berat, data, bandwidth, suhu, dan waktu.',icon:Ruler,group:'Converter'},
];
const attempt = (fn) => { try { return {value:fn(),error:''}; } catch(e) {return {value:null,error:e.message||'Input tidak valid'};} };
function CopyValue({value,label='Copy'}) {
  const [status,setStatus] = useState('');
  async function copy(){try{await navigator.clipboard.writeText(String(value));setStatus('Copied');}catch{setStatus('Copy failed');}}
  return <button type="button" className="dt-copy" onClick={copy} disabled={value===undefined || value===null || value===''}><Copy size={15}/>{status||label}</button>;
}
function Result({value,error,code=true}) {
  if(error) return <p className="dt-error" role="alert">{error}</p>;
  return <div className="dt-result">{code?<pre><code>{String(value??'')}</code></pre>:<p>{String(value??'')}</p>}<CopyValue value={value}/></div>;
}
function TextArea({title,value,onChange,rows=6,placeholder=''}) {
  return <label className="dt-field"><span>{title}</span><textarea rows={rows} spellCheck={false} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>;
}
function TextField({title,value,onChange,type='text',placeholder=''}) {
  return <label className="dt-field"><span>{title}</span><input type={type} spellCheck={false} value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/></label>;
}
function Select({title,value,onChange,options}) {
  return <label className="dt-field"><span>{title}</span><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=>typeof o==='string'?<option key={o} value={o}>{o}</option>:<option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
}
function JSONTool(){
  const [input,setInput]=useState('{"device":"MikroTik","ports":["ether1","ether2"]}');
  const [compact,setCompact]=useState(false);
  const data=attempt(()=>jsonFormat(input,compact?0:2));
  return <div className="dt-stack"><TextArea title="JSON input" value={input} onChange={setInput} rows={9}/><label className="dt-check"><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/> Minify output</label>{!data.error&&<p className="dt-hint">Valid JSON · Type: {data.value.type}</p>}<Result value={data.value?.formatted} error={data.error}/></div>;
}
function Base64Tool(){
  const [input,setInput]=useState('CCFS — Network & AI');const [mode,setMode]=useState('encode');
  const data=attempt(()=>mode==='encode'?base64Encode(input):base64Decode(input));
  return <div className="dt-stack"><Select title="Mode" value={mode} onChange={setMode} options={[{value:'encode',label:'Encode text → Base64'},{value:'decode',label:'Decode Base64 → text'}]}/><TextArea title={mode==='encode'?'UTF-8 text':'Base64 text'} value={input} onChange={setInput}/><Result value={data.value} error={data.error}/><p className="dt-hint">Data tetap di browser. Dukungan teks Unicode/UTF-8.</p></div>;
}
function URLTool(){
  const [input,setInput]=useState('name=CCFS & VLAN=10');const [mode,setMode]=useState('encode');
  const data=attempt(()=>mode==='encode'?urlEncode(input):urlDecode(input));
  return <div className="dt-stack"><Select title="Mode" value={mode} onChange={setMode} options={[{value:'encode',label:'Encode URI component'},{value:'decode',label:'Decode URI component'}]}/><TextArea title="Value" value={input} onChange={setInput}/><Result value={data.value} error={data.error}/><p className="dt-hint">Menggunakan encodeURIComponent/decodeURIComponent, bukan encode URI penuh.</p></div>;
}
function JwtTool(){
  const [token,setToken]=useState('');const data=token.trim()?attempt(()=>decodeJwt(token)):{value:null,error:''};
  return <div className="dt-stack"><div className="dt-warning"><AlertTriangle size={18}/><span>Decode ≠ verify. Jangan tempel token produksi atau rahasia. Token tidak dikirim ke server oleh fitur ini dan tidak disimpan.</span></div><TextArea title="JWT compact token" value={token} onChange={setToken} rows={5} placeholder="eyJhbGciOi..."/>{data.error?<p className="dt-error" role="alert">{data.error}</p>:data.value?<><h3>Header</h3><Result value={JSON.stringify(data.value.header,null,2)}/><h3>Payload</h3><Result value={JSON.stringify(data.value.payload,null,2)}/><p className="dt-warning dt-block">{data.value.warning}</p></>:<div className="dt-empty">Masukkan JWT untuk melihat header dan payload secara lokal.</div>}</div>;
}
function RegexTool(){
  const [pattern,setPattern]=useState('\\b(?:ether|wlan)\\d+\\b');const [flags,setFlags]=useState('gi');const [input,setInput]=useState('ether1, wlan2, switch1, ether5');
  const data=attempt(()=>regexMatches(pattern,flags,input));
  return <div className="dt-stack"><div className="dt-grid2"><TextField title="Regex pattern (without / /)" value={pattern} onChange={setPattern}/><TextField title="Flags, e.g. gi" value={flags} onChange={setFlags}/></div><TextArea title="Test text" value={input} onChange={setInput} rows={6}/>{data.error?<p className="dt-error" role="alert">{data.error}</p>:<><p className="dt-hint">{data.value.length} match(es), maksimal 100 hasil.</p><Result value={data.value.length?data.value.map((m,i)=>`${i+1}. index ${m.index}: ${JSON.stringify(m.text)}${m.groups.length?' | groups '+JSON.stringify(m.groups):''}`).join('\n'):'No matches'}/></>}<p className="dt-hint">Pola kompleks dapat membuat browser lambat. Panjang input dibatasi dan sebagian pola berisiko ditolak; ini bukan sandbox regex.</p></div>;
}
function MarkdownTool(){
  const [content,setContent]=useState('# Catatan Teknik\n\n## Router\n- VLAN 10\n- DHCP\n\n```bash\n/ip address print\n```');
  function exportMd(){const blob=new Blob([content],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ccfs-note.md';a.click();URL.revokeObjectURL(url);}
  return <div className="dt-stack"><div className="dt-actions"><button type="button" className="secondary-button" onClick={exportMd}><Download size={16}/> Export .md</button><CopyValue value={content} label="Copy Markdown"/></div><div className="dt-markdown-grid"><TextArea title="Markdown" value={content} onChange={setContent} rows={16}/><section className="dt-preview" aria-label="Markdown preview"><strong>Preview</strong><MarkdownPreview content={content} notes={[]} openNote={()=>{}}/></section></div><p className="dt-hint">Preview aman dan ringan (heading, list, quote, bold, italic, code). HTML mentah tidak dieksekusi. Isi editor bersifat sementara; gunakan Knowledge Base untuk catatan tersimpan.</p></div>;
}
function HashTool(){
  const [input,setInput]=useState('CCFS');const [algorithm,setAlgorithm]=useState('SHA-256');const [state,setState]=useState({value:'',error:''});
  async function calculate(e){e.preventDefault();setState({value:'',error:''});try{setState({value:await shaDigest(input,algorithm),error:''});}catch(err){setState({value:'',error:err.message});}}
  return <form className="dt-stack" onSubmit={calculate}><Select title="Algorithm" value={algorithm} onChange={value=>{setAlgorithm(value);setState({value:'',error:''});}} options={['SHA-256','SHA-384','SHA-512']}/><TextArea title="Text to hash" value={input} onChange={value=>{setInput(value);setState({value:'',error:''});}}/><button type="submit" className="primary-button dt-fit"><Fingerprint size={16}/> Generate hash</button>{(state.value||state.error)&&<Result value={state.value} error={state.error}/>}<p className="dt-hint">SHA-2 bukan enkripsi. Jangan gunakan hash biasa untuk penyimpanan password; gunakan skema hashing password yang sesuai di server.</p></form>;
}
function TimestampTool(){
  const [input,setInput]=useState('1765008000');const [unit,setUnit]=useState('auto');const result=attempt(()=>parseTimestamp(input,unit));
  return <div className="dt-stack"><div className="dt-grid2"><TextField title="Timestamp or ISO 8601 date" value={input} onChange={setInput}/><Select title="Numeric timestamp unit" value={unit} onChange={setUnit} options={[{value:'auto',label:'Auto (estimate)'},{value:'s',label:'Seconds'},{value:'ms',label:'Milliseconds'}]}/></div>{result.error?<p className="dt-error" role="alert">{result.error}</p>:<div className="dt-fields-results">{Object.entries(result.value).map(([key,value])=><div key={key}><strong>{key}</strong><code>{value}</code><CopyValue value={value}/></div>)}</div>}<p className="dt-hint">Angka dalam mode Auto diperkirakan sebagai detik atau milidetik berdasarkan besar nilainya. Untuk tanggal penting, pilih unit eksplisit.</p></div>;
}
function ColorTool(){
  const [hex,setHex]=useState('#805CF3');const [r,setR]=useState('128'),[g,setG]=useState('92'),[b,setB]=useState('243');
  const parsed=attempt(()=>hexToRgb(hex));
  const fromRgb=attempt(()=>rgbToHex(r,g,b));
  const normalized=parsed.value?.hex;
  return <div className="dt-stack"><div className="dt-grid2"><TextField title="HEX color" value={hex} onChange={setHex}/><label className="dt-field"><span>Color picker</span><input type="color" value={normalized||'#805CF3'} onChange={e=>setHex(e.target.value)}/></label></div>{parsed.error?<p className="dt-error" role="alert">{parsed.error}</p>:<><div className="dt-swatch" style={{backgroundColor:normalized}}/><div className="dt-fields-results"><div><strong>HEX</strong><code>{normalized}</code><CopyValue value={normalized}/></div><div><strong>RGB</strong><code>{`rgb(${parsed.value.r}, ${parsed.value.g}, ${parsed.value.b})`}</code><CopyValue value={`rgb(${parsed.value.r}, ${parsed.value.g}, ${parsed.value.b})`}/></div><div><strong>Relative luminance</strong><code>{luminance(hex).toFixed(4)}</code></div></div></>}
    <h3>RGB → HEX</h3><div className="dt-grid3"><TextField title="R" value={r} onChange={setR} type="number"/><TextField title="G" value={g} onChange={setG} type="number"/><TextField title="B" value={b} onChange={setB} type="number"/></div><Result value={fromRgb.value} error={fromRgb.error}/></div>;
}
function UnitsTool(){
  const [category,setCategory]=useState('length');const [from,setFrom]=useState('km'),[to,setTo]=useState('m'),[value,setValue]=useState('1');
  const options=UNIT_OPTIONS[category];const result=attempt(()=>convertUnits(value,category,from,to));
  return <div className="dt-stack"><Select title="Category" value={category} onChange={c=>{setCategory(c);setFrom(UNIT_OPTIONS[c][0]);setTo(UNIT_OPTIONS[c][1]);}} options={Object.keys(UNIT_OPTIONS)}/><div className="dt-grid3"><TextField title="Amount" value={value} onChange={setValue} type="number"/><Select title="From" value={from} onChange={setFrom} options={options}/><Select title="To" value={to} onChange={setTo} options={options}/></div>{result.error?<p className="dt-error" role="alert">{result.error}</p>:<Result value={`${Number(result.value.toPrecision(12))} ${to}`}/>}<p className="dt-hint">KB / MB / GB menggunakan basis 1000; KiB / MiB / GiB menggunakan basis 1024.</p></div>;
}
const COMPONENTS = {json:JSONTool,base64:Base64Tool,url:URLTool,jwt:JwtTool,regex:RegexTool,markdown:MarkdownTool,hash:HashTool,timestamp:TimestampTool,color:ColorTool,units:UnitsTool};
export default function DeveloperToolsPage(){
  const [active,setActive]=useState(null),[search,setSearch]=useState('');
  const selected=TOOLS.find(t=>t.id===active);
  const visible=useMemo(()=>TOOLS.filter(t=>`${t.name} ${t.description} ${t.group}`.toLowerCase().includes(search.trim().toLowerCase())),[search]);
  if(selected){const Component=COMPONENTS[selected.id],Icon=selected.icon;
    return <main className="page-content dt-page"><button type="button" className="secondary-button dt-back" onClick={()=>setActive(null)}><ArrowLeft size={17}/> All developer tools</button><header className="dt-title"><div className="dt-heading-icon"><Icon size={23}/></div><div><span className="eyebrow">ENGINEERING · PHASE 3.4</span><h1>{selected.name}</h1><p>{selected.description}</p></div></header><section className="panel dt-workspace"><Component/></section><footer className="footer"><span>CCFS · Developer Tools</span><span>Offline-first · No backend required</span></footer></main>;
  }
  return <main className="page-content dt-page"><header className="dt-title"><div className="dt-heading-icon"><Braces size={25}/></div><div><span className="eyebrow">ENGINEERING · PHASE 3.4</span><h1>Developer Tools</h1><p>10 utilities untuk coding, encoding, format data, dan konversi. Pilih satu tool untuk mode fokus.</p></div></header><label className="dt-search"><Search size={19}/><input type="search" value={search} placeholder="Search developer tools..." onChange={e=>setSearch(e.target.value)} aria-label="Search developer tools"/>{search&&<button type="button" aria-label="Clear search" onClick={()=>setSearch('')}><RotateCcw size={16}/></button>}</label>
    <div className="dt-tool-grid">{visible.map(t=>{const Icon=t.icon;return <button type="button" key={t.id} className="dt-tool-card" onClick={()=>{setActive(t.id);window.scrollTo({top:0});}}><span className="dt-icon"><Icon size={21}/></span><span className="dt-tool-group">{t.group}</span><strong>{t.name}</strong><small>{t.description}</small></button>;})}</div>{visible.length===0&&<div className="panel dt-empty">No tools found. Try another search.</div>}<footer className="footer"><span>CCFS · Engineering Suite</span><span>Phase 3.4 · Developer Tools</span></footer></main>;
}
