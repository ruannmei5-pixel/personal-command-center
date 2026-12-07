import {test} from 'node:test';import assert from 'node:assert/strict';import {inventory,normalizeReview,summarize} from '../../src/features/engineering/security/securityModel.mjs';
test('offline is unknown',()=>assert.equal(inventory([{address:'10.0.0.1'}],null)[0].approval,'unknown'));
test('approved only exact match',()=>assert.equal(inventory([{address:'10.0.0.1'}],{connected:true,allowedIPv4:['10.0.0.2']})[0].approval,'not-approved'));
test('approved',()=>assert.equal(inventory([{address:'10.0.0.1'}],{connected:true,allowedIPv4:['10.0.0.1']})[0].approval,'approved'));
test('evidence required',()=>assert.deepEqual(normalizeReview({updates:{state:'pass',evidence:' '}}),{}));
test('unknown not counted as pass',()=>assert.deepEqual(summarize({updates:{state:'finding',evidence:'update pending'}}),{reviewed:1,findings:1,passed:0,unknown:5}));
