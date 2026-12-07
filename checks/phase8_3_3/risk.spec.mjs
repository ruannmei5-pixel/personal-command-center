import {test} from 'node:test';import assert from 'node:assert/strict';import {assess,report} from '../../src/features/engineering/security/riskModel.mjs';
const v=state=>({state,evidence:'verified manually'});
test('empty unknown',()=>{assert.equal(assess({}).score,null);assert.equal(assess({}).coverage,0)});
test('partial pass not full coverage',()=>{const a=assess({updates:v('pass')});assert.equal(a.score,0);assert.equal(a.coverage,17)});
test('weighted finding',()=>assert.equal(assess({updates:v('finding'),backup:v('pass')}).score,60));
test('NA excluded',()=>assert.equal(assess({wifi:v('na')}).applicable,5));
test('missing evidence ignored',()=>assert.equal(assess({updates:{state:'pass'}}).score,null));
test('report excludes evidence text',()=>assert.ok(!JSON.stringify(report({name:'test',address:'10.0.0.1'},{updates:v('pass')})).includes('verified manually')));
