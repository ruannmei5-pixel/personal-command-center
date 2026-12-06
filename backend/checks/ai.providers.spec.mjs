import test from 'node:test';
import assert from 'node:assert/strict';
import { AiProviderError, callProvider, publicProviders } from '../src/ai/providers.mjs';
const messages = [{role:'user',content:'Halo'}];
test('Public provider status never exposes cloud key', () => {
  const status = publicProviders({OPENAI_API_KEY:'super-secret',CCFS_AI_OLLAMA_ENABLED:'1'});
  assert.equal(status.length, 4);
  assert.equal(status[1].configured,true);
  assert.equal(JSON.stringify(status).includes('super-secret'),false);
});
test('Unconfigured provider returns actionable status', async () => {
  await assert.rejects(callProvider({provider:'openai',messages,env:{}}),e=>e instanceof AiProviderError && e.code==='not_configured');
});
test('Ollama uses loopback, selected model and nonstreaming API', async () => {
  const calls=[];
  const value=await callProvider({provider:'ollama',messages,env:{CCFS_AI_OLLAMA_ENABLED:'1',CCFS_AI_OLLAMA_MODEL:'qwen3:4b'},fetchImpl:async (url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>({message:{content:'Halo juga'}})};}});
  assert.equal(value.text,'Halo juga');
  assert.equal(calls[0].url,'http://127.0.0.1:11434/api/chat');
  assert.equal(JSON.parse(calls[0].opts.body).stream,false);
});
test('Ollama rejects URLs outside loopback', async () => {
  await assert.rejects(callProvider({provider:'ollama',messages,env:{CCFS_AI_OLLAMA_ENABLED:'1',CCFS_AI_OLLAMA_BASE_URL:'http://example.com:11434'}}),/localhost|127\.0\.0\.1/);
});
test('Cloud adapter keeps key in authorization header and disables response storage', async () => {
  let called;
  const value=await callProvider({provider:'openai',messages,env:{OPENAI_API_KEY:'secret-example',CCFS_AI_OPENAI_MODEL:'test-model'},fetchImpl:async(url,opts)=>{called={url,opts};return {ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'Jawaban'}]}]})};}});
  assert.equal(value.text,'Jawaban');
  assert.equal(called.url,'https://api.openai.com/v1/responses');
  assert.equal(called.opts.headers.Authorization,'Bearer secret-example');
  assert.equal(JSON.parse(called.opts.body).store,false);
});
test('Provider failure returns safe error without leaking key', async () => {
  await assert.rejects(callProvider({provider:'openai',messages,env:{OPENAI_API_KEY:'secret-example'},fetchImpl:async()=>({ok:false,status:401})}), e=>e.code==='provider_auth'&&!e.message.includes('secret-example'));
});
