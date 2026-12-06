import test from 'node:test';
import assert from 'node:assert/strict';
import { jsonFormat, base64Encode, base64Decode, urlEncode, urlDecode, decodeJwt, shaDigest } from '../models/encoding.js';
import { regexMatches, validateRegex } from '../models/regex.js';
import { convertUnits, hexToRgb, normalizeHex, rgbToHex, luminance, parseTimestamp } from '../models/converters.js';

test('JSON formatting preserves data and reports syntax errors',()=>{
  const result=jsonFormat('{"a":[1,true,null]}');
  assert.equal(result.type,'object');
  assert.deepEqual(JSON.parse(result.formatted),{a:[1,true,null]});
  assert.equal(jsonFormat('null').type,'null');
  assert.throws(()=>jsonFormat('{invalid}'));
});
test('Base64 UTF-8 round trip incl emoji and invalid input',()=>{
  for(const s of ['','Halo CCFS','日本語 🚀','é\u0000'])assert.equal(base64Decode(base64Encode(s)),s);
  assert.throws(()=>base64Decode('!!'));
  assert.throws(()=>base64Decode('wA=='),/encoded|valid|UTF/i);
});
test('URL component encoding round-trip',()=>{
  const text='VLAN 10 & router/ポート?';
  assert.equal(urlDecode(urlEncode(text)),text);
  assert.throws(()=>urlDecode('%XX'));
});
test('JWT decodes header/payload but does not verify',()=>{
  const h=base64Encode(JSON.stringify({alg:'none',typ:'JWT'})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
  const p=base64Encode(JSON.stringify({sub:'demo',role:'viewer'})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
  const decoded=decodeJwt(`${h}.${p}.signature`);
  assert.equal(decoded.payload.sub,'demo');
  assert.match(decoded.warning,/TIDAK diverifikasi/);
  assert.throws(()=>decodeJwt('bad.token'));
});
test('SHA-256 digest has known vector',async()=>{
  assert.equal(await shaDigest('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  await assert.rejects(()=>shaDigest('a','MD5'));
});
test('regex matching and safety limits',()=>{
  assert.deepEqual(regexMatches('ether\\d+','g','ether1 ether2').map(m=>m.text),['ether1','ether2']);
  assert.deepEqual(regexMatches('^x','g','ab'),[]);
  assert.throws(()=>validateRegex('(a+)+','g'),/berisiko/);
  assert.throws(()=>validateRegex('x','gg'));
  assert.throws(()=>regexMatches('a','g','x'.repeat(4000)),/maksimal/);
});
test('unit conversions with decimal and binary units',()=>{
  assert.equal(convertUnits('1','length','km','m'),1000);
  assert.equal(convertUnits(1,'data','MiB','B'),1048576);
  assert.equal(convertUnits(1,'speed','MB/s','Mbps'),8);
  assert.ok(Math.abs(convertUnits(32,'temperature','F','C'))<1e-10);
  assert.throws(()=>convertUnits(-274,'temperature','C','K'),/mutlak/);
});
test('color parsing and RGB boundaries',()=>{
  assert.equal(normalizeHex('#aF0'),'#AAFF00');
  assert.deepEqual(hexToRgb('#FF0000'),{hex:'#FF0000',r:255,g:0,b:0});
  assert.equal(rgbToHex(0,128,255),'#0080FF');
  assert.equal(luminance('#000000'),0);
  assert.throws(()=>rgbToHex(256,0,0));
  assert.throws(()=>normalizeHex('#ZZFF00'));
});
test('timestamps distinguish seconds and milliseconds',()=>{
  assert.equal(parseTimestamp('0','s').iso,'1970-01-01T00:00:00.000Z');
  assert.equal(parseTimestamp('1700000000000','ms').unixSeconds,1700000000);
  assert.equal(parseTimestamp('2026-12-06T00:00:00Z').iso,'2026-12-06T00:00:00.000Z');
  assert.throws(()=>parseTimestamp('not a date'));
});
