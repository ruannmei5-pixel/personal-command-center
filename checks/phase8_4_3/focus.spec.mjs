import test from 'node:test';import assert from 'node:assert/strict';import {nextFocus} from '../../src/features/dashboard/focusModel.mjs';
test('enter',()=>assert.equal(nextFocus(false,'enter'),true));
test('exit',()=>assert.equal(nextFocus(true,'exit'),false));
test('escape',()=>assert.equal(nextFocus(true,'escape'),false));
test('toggle both ways',()=>{assert.equal(nextFocus(false,'toggle'),true);assert.equal(nextFocus(true,'toggle'),false)});
test('unknown action preserves focus',()=>assert.equal(nextFocus(true,'unknown'),true));
