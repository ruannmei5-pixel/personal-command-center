import test from 'node:test';
import assert from 'node:assert/strict';
import { AiProviderError, callProvider, publicProviders } from '../src/ai/providers.mjs';

const messages = [{ role: 'user', content: 'Halo' }];
const NVIDIA_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';

test('Public provider status includes four providers and never exposes API keys', () => {
  const env = {
    OPENAI_API_KEY: 'fake-openai-test-secret',
    OPENROUTER_API_KEY: 'fake-openrouter-test-secret',
    NVIDIA_API_KEY: 'fake-nvidia-test-secret',
    CCFS_AI_NVIDIA_MODEL: NVIDIA_MODEL,
    CCFS_AI_OLLAMA_ENABLED: '0',
  };
  const providers = publicProviders(env);
  assert.deepEqual(providers.map(p => p.id), ['ollama', 'openai', 'openrouter', 'nvidia']);
  for (const id of ['openai', 'openrouter', 'nvidia']) {
    assert.equal(providers.find(p => p.id === id)?.configured, true, `${id} should be configured`);
  }
  assert.equal(providers.find(p => p.id === 'ollama')?.configured, false, 'Ollama should be disabled');
  assert.equal(providers.find(p => p.id === 'nvidia')?.model, NVIDIA_MODEL);
  const exposed = JSON.stringify(providers);
  for (const secret of [env.OPENAI_API_KEY, env.OPENROUTER_API_KEY, env.NVIDIA_API_KEY]) {
    assert.equal(exposed.includes(secret), false, 'API keys must never be public');
  }
});

test('Unconfigured provider returns actionable status', async () => {
  await assert.rejects(callProvider({ provider: 'openai', messages, env: {} }), e => e instanceof AiProviderError && e.code === 'not_configured');
});

test('Ollama uses loopback, selected model and nonstreaming API', async () => {
  const calls = [];
  const value = await callProvider({
    provider: 'ollama', messages,
    env: { CCFS_AI_OLLAMA_ENABLED: '1', CCFS_AI_OLLAMA_MODEL: 'qwen3:4b' },
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts });
      return { ok: true, json: async () => ({ message: { content: 'Halo juga' } }) };
    },
  });
  assert.equal(value.text, 'Halo juga');
  assert.equal(calls[0].url, 'http://127.0.0.1:11434/api/chat');
  assert.equal(JSON.parse(calls[0].opts.body).stream, false);
});

test('Ollama rejects URLs outside loopback', async () => {
  await assert.rejects(callProvider({
    provider: 'ollama', messages,
    env: { CCFS_AI_OLLAMA_ENABLED: '1', CCFS_AI_OLLAMA_BASE_URL: 'http://example.com:11434' },
  }), /localhost|127\.0\.0\.1/);
});

test('OpenAI adapter keeps key in header and disables response storage', async () => {
  let called;
  const value = await callProvider({
    provider: 'openai', messages,
    env: { OPENAI_API_KEY: 'fake-openai-key', CCFS_AI_OPENAI_MODEL: 'test-model' },
    fetchImpl: async (url, opts) => {
      called = { url, opts };
      return { ok: true, json: async () => ({ output: [{ content: [{ type: 'output_text', text: 'Jawaban' }] }] }) };
    },
  });
  assert.equal(value.text, 'Jawaban');
  assert.equal(called.url, 'https://api.openai.com/v1/responses');
  assert.equal(called.opts.headers.Authorization, 'Bearer fake-openai-key');
  assert.equal(JSON.parse(called.opts.body).store, false);
});

test('Provider failure returns safe error without leaking key', async () => {
  await assert.rejects(callProvider({
    provider: 'openai', messages,
    env: { OPENAI_API_KEY: 'fake-openai-key' },
    fetchImpl: async () => ({ ok: false, status: 401 }),
  }), e => e.code === 'provider_auth' && !e.message.includes('fake-openai-key'));
});

test('NVIDIA adapter uses selected model and does not expose API key in response', async () => {
  let called;
  const result = await callProvider({
    provider: 'nvidia', messages,
    env: { NVIDIA_API_KEY: 'fake-nvidia-key', CCFS_AI_NVIDIA_MODEL: NVIDIA_MODEL },
    fetchImpl: async (url, options) => {
      called = { url, options };
      return { ok: true, json: async () => ({ choices: [{ message: { content: 'Halo dari NVIDIA' } }] }) };
    },
  });
  assert.equal(result.text, 'Halo dari NVIDIA');
  assert.equal(result.model, NVIDIA_MODEL);
  assert.equal(called.url, 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.equal(called.options.headers.Authorization, 'Bearer fake-nvidia-key');
  assert.equal(JSON.parse(called.options.body).model, NVIDIA_MODEL);
  assert.equal(JSON.stringify(result).includes('fake-nvidia-key'), false);
});

test('OpenRouter adapter uses chat completions endpoint', async () => {
  let url;
  const result = await callProvider({
    provider: 'openrouter', messages,
    env: { OPENROUTER_API_KEY: 'fake-openrouter-key', CCFS_AI_OPENROUTER_MODEL: 'openrouter/auto' },
    fetchImpl: async (target) => {
      url = target;
      return { ok: true, json: async () => ({ choices: [{ message: { content: 'Halo dari OpenRouter' } }] }) };
    },
  });
  assert.equal(url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(result.text, 'Halo dari OpenRouter');
});
