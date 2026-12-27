import { describe, expect, it } from 'vitest';
import type { Env } from './env';
import { callLlm, geminiThinkingConfig, LlmError, resolveProvider, type FetchLike } from './llm';

interface Captured {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

function capture(response: { status?: number; body?: unknown } = {}, delayMs = 0): { fetchImpl: FetchLike; calls: Captured[] } {
  const calls: Captured[] = [];
  const fetchImpl: FetchLike = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => {
      headers[k] = v;
    });
    calls.push({
      url,
      method: (init?.method ?? 'GET').toUpperCase(),
      headers,
      body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {},
    });
    if (delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, delayMs);
        const signal = init?.signal;
        const abort = (): void => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        };
        if (signal) {
          if (signal.aborted) abort();
          else signal.addEventListener('abort', abort, { once: true });
        }
      });
    }
    return new Response(JSON.stringify(response.body ?? {}), {
      status: response.status ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  return { fetchImpl, calls };
}

const GEMINI_ENV: Env = { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'gemini-key-not-real' };

describe('resolveProvider', () => {
  it('honours LLM_PROVIDER=gemini even when an OpenAI key also exists, and uses the verified flash default', () => {
    const resolved = resolveProvider({ ...GEMINI_ENV, OPENAI_API_KEY: 'openai-key-not-real' });
    expect(resolved).toMatchObject({ provider: 'gemini', model: 'gemini-3.8-flash', apiKey: 'gemini-key-not-real' });
  });

  it('uses GEMINI_MODEL when set and returns null when the wanted provider has no key', () => {
    expect(resolveProvider({ ...GEMINI_ENV, GEMINI_MODEL: 'gemini-2.5-flash' })?.model).toBe('gemini-2.5-flash');
    expect(resolveProvider({ LLM_PROVIDER: 'gemini', OPENAI_API_KEY: 'openai-key-not-real' })).toBeNull();
    expect(resolveProvider({})).toBeNull();
  });
});

describe('callLlm — Gemini generateContent adapter', () => {
  it('calls generateContent with x-goog-api-key header (never a key in the URL) and JSON output config', async () => {
    const { fetchImpl, calls } = capture({
      body: { candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] },
    });
    const result = await callLlm(
      GEMINI_ENV,
      { system: 'SYSTEM RULES', user: '{"task":"generate_report"}', maxOutputTokens: 6000 },
      fetchImpl,
    );
    expect(result).toEqual({ text: '{"ok":true}', provider: 'gemini', model: 'gemini-3.8-flash' });
    expect(calls.length).toBe(1);
    expect(calls[0].method).toBe('POST');
    expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
    expect(calls[0].url).not.toContain('gemini-key-not-real');
    expect(calls[0].url).not.toContain('key=');
    expect(calls[0].headers['x-goog-api-key']).toBe('gemini-key-not-real');
    expect(calls[0].headers['content-type']).toBe('application/json');
    expect(calls[0].body).toMatchObject({
      systemInstruction: { parts: [{ text: 'SYSTEM RULES' }] },
      contents: [{ role: 'user', parts: [{ text: '{"task":"generate_report"}' }] }],
    });
    expect(calls[0].body.generationConfig).toEqual({
      temperature: 0.7,
      maxOutputTokens: 6000,
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: 'low' },
    });
  });

  it('uses low thinking for Gemini 3.x only and leaves Gemini 2.5 settings untouched', async () => {
    expect(geminiThinkingConfig('gemini-3.8-flash')).toEqual({ thinkingLevel: 'low' });
    expect(geminiThinkingConfig('gemini-3.5-flash-lite')).toEqual({ thinkingLevel: 'low' });
    expect(geminiThinkingConfig('gemini-2.5-flash')).toBeNull();

    const { fetchImpl, calls } = capture({ body: { candidates: [{ content: { parts: [{ text: 'ok' }] } }] } });
    await callLlm({ ...GEMINI_ENV, GEMINI_MODEL: 'gemini-2.5-flash' }, { system: 's', user: 'u' }, fetchImpl);
    const config = calls[0].body.generationConfig as Record<string, unknown>;
    expect(config.thinkingConfig).toBeUndefined();
    expect(config.responseMimeType).toBe('application/json');
  });

  it('joins multiple response parts and maps upstream/empty/unreadable replies to LlmError', async () => {
    const multi = capture({ body: { candidates: [{ content: { parts: [{ text: '{"a":' }, { text: '1}' }] } }] } });
    expect((await callLlm(GEMINI_ENV, { system: 's', user: 'u' }, multi.fetchImpl)).text).toBe('{"a":1}');

    const denied = capture({ status: 402, body: { error: { code: 402, status: 'RESOURCE_EXHAUSTED' } } });
    await expect(callLlm(GEMINI_ENV, { system: 's', user: 'u' }, denied.fetchImpl)).rejects.toMatchObject({
      name: 'LlmError',
      code: 'upstream',
      message: 'Model provider responded with 402.',
    });

    const empty = capture({ body: { candidates: [{ content: { parts: [] } }] } });
    await expect(callLlm(GEMINI_ENV, { system: 's', user: 'u' }, empty.fetchImpl)).rejects.toMatchObject({ code: 'empty' });

    const notJson = async (): Promise<Response> => new Response('<html>', { status: 200 });
    await expect(callLlm(GEMINI_ENV, { system: 's', user: 'u' }, notJson)).rejects.toMatchObject({ code: 'upstream' });

    const network = async (): Promise<Response> => {
      throw new TypeError('network down');
    };
    await expect(callLlm(GEMINI_ENV, { system: 's', user: 'u' }, network)).rejects.toBeInstanceOf(LlmError);

    await expect(callLlm({}, { system: 's', user: 'u' }, denied.fetchImpl)).rejects.toMatchObject({ code: 'not_configured' });
  });

  it('aborts a slow provider call as a timeout', async () => {
    const { fetchImpl } = capture({ body: { candidates: [] } }, 30);
    await expect(callLlm(GEMINI_ENV, { system: 's', user: 'u' }, fetchImpl, 5)).rejects.toMatchObject({
      name: 'LlmError',
      code: 'timeout',
    });
  });
});
