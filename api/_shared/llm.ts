/**
 * LLM provider abstraction for the M2 Worker — plain fetch adapters for OpenAI, Anthropic and
 * Gemini (compatible chat/messages/generateContent endpoints). No SDK, no vendor dependency.
 *
 * Keys come only from the Worker env (wrangler secrets). Request bodies are never logged.
 */
import type { Env } from './env';

export type LlmProvider = 'openai' | 'anthropic' | 'gemini';

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export class LlmError extends Error {
  code: 'not_configured' | 'upstream' | 'empty' | 'timeout';
  constructor(code: LlmError['code'], message: string) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
  }
}

export interface LlmRequest {
  system: string;
  user: string;
  maxOutputTokens?: number;
}

export interface LlmResult {
  text: string;
  provider: LlmProvider;
  model: string;
}

export interface ResolvedProvider {
  provider: LlmProvider;
  model: string;
  apiKey: string;
}

const DEFAULT_MODELS: Record<LlmProvider, string> = {
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-sonnet-4-5',
  // Latest low-cost Flash model available to the key (verified against the model list).
  gemini: 'gemini-3.8-flash',
};

/**
 * Gemini 3.x models default to MEDIUM thinking, which bills as output tokens and can eat
 * into a tight maxOutputTokens budget. LOW keeps latency and cost down for report writing.
 * Gemini 2.5 models use the integer thinkingBudget field instead, so no thinking config is
 * sent to them here (their default stays unchanged).
 */
export function geminiThinkingConfig(model: string): { thinkingLevel: string } | null {
  return /^gemini-3(?:\.|-|$)/i.test(model) ? { thinkingLevel: 'low' } : null;
}

export function resolveProvider(env: Env): ResolvedProvider | null {
  const wanted = (env.LLM_PROVIDER || '').trim().toLowerCase();
  const candidates: LlmProvider[] = ['openai', 'anthropic', 'gemini'];
  const order: LlmProvider[] =
    wanted === 'openai' || wanted === 'anthropic' || wanted === 'gemini'
      ? [wanted]
      : candidates;

  for (const provider of order) {
    if (provider === 'openai' && env.OPENAI_API_KEY) {
      return { provider, apiKey: env.OPENAI_API_KEY, model: env.OPENAI_MODEL || DEFAULT_MODELS.openai };
    }
    if (provider === 'anthropic' && env.ANTHROPIC_API_KEY) {
      return { provider, apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL || DEFAULT_MODELS.anthropic };
    }
    if (provider === 'gemini' && env.GEMINI_API_KEY) {
      return { provider, apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL || DEFAULT_MODELS.gemini };
    }
  }
  return null;
}

interface OpenAiResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}
interface AnthropicResponse {
  content?: Array<{ type?: string; text?: string }>;
}
interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}

export async function callLlm(
  env: Env,
  req: LlmRequest,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 60000,
): Promise<LlmResult> {
  const resolved = resolveProvider(env);
  if (!resolved) throw new LlmError('not_configured', 'No LLM API key is configured on the server.');

  const { provider, model, apiKey } = resolved;
  const maxTokens = req.maxOutputTokens ?? 4500;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let url: string;
    let init: RequestInit;
    if (provider === 'openai') {
      url = 'https://api.openai.com/v1/chat/completions';
      init = {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.7,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      };
    } else if (provider === 'anthropic') {
      url = 'https://api.anthropic.com/v1/messages';
      init = {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature: 0.7,
          system: req.system,
          messages: [{ role: 'user', content: req.user }],
        }),
        signal: controller.signal,
      };
    } else {
      url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const thinking = geminiThinkingConfig(model);
      init = {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: 'user', parts: [{ text: req.user }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: maxTokens,
            responseMimeType: 'application/json',
            ...(thinking ? { thinkingConfig: thinking } : {}),
          },
        }),
        signal: controller.signal,
      };
    }

    let res: Response;
    try {
      res = await fetchImpl(url, init);
    } catch (error) {
      if (controller.signal.aborted) throw new LlmError('timeout', 'The model took too long to answer.');
      throw new LlmError('upstream', `Model request failed: ${error instanceof Error ? error.name : 'network'}`);
    }
    if (!res.ok) {
      throw new LlmError('upstream', `Model provider responded with ${res.status}.`);
    }

    let text = '';
    try {
      const data = (await res.json()) as unknown;
      if (provider === 'openai') {
        const d = data as OpenAiResponse;
        text = d.choices?.[0]?.message?.content ?? '';
      } else if (provider === 'anthropic') {
        const d = data as AnthropicResponse;
        text = (d.content ?? [])
          .filter((part) => part.type === 'text' || typeof part.text === 'string')
          .map((part) => part.text ?? '')
          .join('');
      } else {
        const d = data as GeminiResponse;
        text = (d.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? '').join('');
      }
    } catch {
      throw new LlmError('upstream', 'Model provider returned unreadable JSON.');
    }

    if (!text.trim()) throw new LlmError('empty', 'The model returned an empty answer.');
    return { text, provider, model };
  } finally {
    clearTimeout(timer);
  }
}
