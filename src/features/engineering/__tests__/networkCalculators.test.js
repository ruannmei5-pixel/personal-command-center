import test from 'node:test';
import assert from 'node:assert/strict';
import {parseIPv4,subnet,maskToPrefix,parseCIDR,summarizeRange,summarizeCIDRs,vlsm} from '../calculators/ipv4.js';
import {parseIPv6,expandIPv6,compressIPv6,classifyIPv6,ipv6Prefix} from '../calculators/ipv6.js';
import {formatMac,bandwidth,mtuMss,validateDnsName} from '../calculators/utilities.js';
test('IPv4 strict validation and boundaries',()=>{
 assert.equal(parseIPv4('0.0.0.0'),0);assert.equal(parseIPv4('255.255.255.255'),4294967295);
 for(const value of ['256.1.1.1','192.168.001.1','1.2.3','1.2.3.4.5','a.b.c.d','-1.2.3.4'])assert.throws(()=>parseIPv4(value));
 assert.equal(maskToPrefix('255.255.255.0'),24); assert.throws(()=>maskToPrefix('255.0.255.0'));
});
test('IPv4 /24, /0, /31 and /32',()=>{
 const s=subnet('192.168.1.10',24);assert.equal(s.network,'192.168.1.0');assert.equal(s.broadcast,'192.168.1.255');assert.equal(s.usable,254);assert.equal(s.wildcard,'0.0.0.255');
 const zero=subnet('10.0.0.1',0);assert.equal(zero.total,4294967296);assert.equal(zero.broadcast,'255.255.255.255');
 const ptp=subnet('10.0.0.4',31);assert.equal(ptp.usable,2);assert.equal(ptp.last,'10.0.0.5');
 const host=subnet('10.0.0.8',32);assert.equal(host.usable,1);assert.equal(host.broadcast,'10.0.0.8');
 assert.equal(parseCIDR('192.168.0.44/24').cidr,'192.168.0.0/24');
});
test('IPv4 range + CIDR aggregation including full address space',()=>{
 assert.deepEqual(summarizeRange('192.168.0.1','192.168.0.2'),['192.168.0.1/32','192.168.0.2/32']);
 assert.deepEqual(summarizeCIDRs('192.168.0.0/25\n192.168.0.128/25'),['192.168.0.0/24']);
 assert.deepEqual(summarizeRange('0.0.0.0','255.255.255.255'),['0.0.0.0/0']);
 assert.throws(()=>summarizeRange('10.0.0.5','10.0.0.4'));
});
test('VLSM allocation, alignment, capacity and validation',()=>{
 const x=vlsm('192.168.10.0/24',[{name:'B',hosts:20},{name:'A',hosts:60},{name:'C',hosts:10}]);
 assert.deepEqual(x.assignments.map(a=>a.cidr),['192.168.10.0/26','192.168.10.64/27','192.168.10.96/28']);
 assert.equal(x.remaining,144);
 assert.throws(()=>vlsm('192.168.0.0/30',[{hosts:50}]));
 assert.throws(()=>vlsm('10.0.0.0/24',[{hosts:-1}]));
});
test('IPv6 expansion, compression and prefix',()=>{
 assert.equal(expandIPv6('2001:db8::1'),'2001:0db8:0000:0000:0000:0000:0000:0001');
 assert.equal(compressIPv6('0:0:0:0:0:0:0:0'),'::');
 assert.equal(compressIPv6('0:0:0:0:0:0:0:1'),'::1');
 assert.equal(compressIPv6('2001:0db8:0:0:1:0:0:1'),'2001:db8::1:0:0:1');
 assert.equal(ipv6Prefix('2001:db8:abcd:12::f',64).network,'2001:db8:abcd:12::');
 assert.equal(ipv6Prefix('2001:db8::1',0).network,'::');
 assert.equal(classifyIPv6('fe80::1'),'Link-local (fe80::/10)');
 assert.equal(classifyIPv6('fc00::1'),'Unique local (fc00::/7)');
 for(const value of ['1:2:3:4:5:6:7','1::2::3','gggg::1','1:2:3:4:5:6:7:8:9'])assert.throws(()=>parseIPv6(value));
});
test('MAC, transfer, MSS and DNS validation',()=>{
 assert.equal(formatMac('aabb.ccdd.eeff'), 'AA:BB:CC:DD:EE:FF');
 assert.equal(formatMac('AA-BB-CC-DD-EE-FF','cisco'),'aabb.ccdd.eeff');
 assert.throws(()=>formatMac('ab:cd'));
 assert.equal(bandwidth({size:1,unit:'GB',speed:100,efficiency:100}).seconds,80);
 assert.throws(()=>bandwidth({size:1,speed:0}));
 assert.equal(mtuMss(1500,4).mss,1460);assert.equal(mtuMss(1500,6).mss,1440);
 assert.equal(mtuMss(1500,4,'TCP',24).mss,1436);
 assert.throws(()=>mtuMss(20));
 assert.equal(validateDnsName('Example.COM.'),'example.com');assert.throws(()=>validateDnsName('https://example.com'));
});
