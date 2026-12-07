import test from 'node:test';
import assert from 'node:assert/strict';
import { API_SECURITY_HEADERS, applyApiSecurityHeaders } from '../../backend/src/securityHeaders.mjs';

test('required security headers are applied to API responses', () => {
  const actual = {};
  applyApiSecurityHeaders({setHeader(name,value){ actual[name] = value; }});
  assert.equal(actual['Cache-Control'], 'no-store');
  assert.equal(actual['X-Content-Type-Options'], 'nosniff');
  assert.equal(actual['Referrer-Policy'], 'no-referrer');
  assert.equal(actual['X-Frame-Options'], 'DENY');
  assert.match(actual['Permissions-Policy'], /camera=\(\)/);
});
test('headers do not claim TLS is enabled on localhost', () => {
  assert.equal('Strict-Transport-Security' in API_SECURITY_HEADERS, false);
});
test('header values are fixed safe strings', () => {
  assert.equal(Object.values(API_SECURITY_HEADERS).every(x => typeof x === 'string' && !/[\r\n]/.test(x)), true);
});
