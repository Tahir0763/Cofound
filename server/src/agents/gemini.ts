import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { config } from '../config.js';

let client: GoogleGenAI | null = null;

/**
 * Models tried in order. Google's newest models are sometimes overloaded (HTTP 503 "high demand") or
 * withdrawn for new users (404), so a busy or missing model never stops the founder's plan: CoFound moves
 * down the chain and returns to the preferred model after a cool-down.
 */
const CHAIN = [...new Set([config.geminiModel, ...config.geminiFallbackModels])];
const COOL_DOWN_MS = 5 * 60_000;
const benchedUntil = new Map<string, number>();
let lastGood = CHAIN[0];
/** Google Search grounding has its own quota (often none on the free tier); pause it after a quota error. */
let groundingPausedUntil = 0;
/** "Low" thinking keeps answers fast (measured ~4 s for a structured reply) — enough for plain-language planning text. */
const THINKING = { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } };

function ai() {
  // retries: 0 — CoFound decides itself whether to retry or switch model, so a busy model fails fast.
  // v1beta: the *-latest aliases and JSON-schema output live there.
  if (!client) client = new GoogleGenAI({ apiKey: config.geminiKey, apiVersion: 'v1beta', httpOptions: { retryOptions: { attempts: 1 } } } as ConstructorParameters<typeof GoogleGenAI>[0]);
  return client;
}

export function currentModel() {
  return lastGood;
}

/** A failure we can explain to the founder in plain words. */
export class AgentError extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Failure = { kind: 'switch' | 'fatal' | 'network' | 'other'; message: string };

function describe(err: unknown): Failure {
  const raw = err instanceof Error ? err.message : String(err);
  const status = Number((err as { status?: number })?.status ?? (raw.match(/"code":\s*(\d{3})/)?.[1] ?? 0));
  if (status === 401 || status === 403 || /API key not valid|PERMISSION_DENIED|API_KEY_INVALID/i.test(raw))
    return { kind: 'fatal', message: 'The AI service rejected the API key. Check the Gemini key in Settings or the server .env file.' };
  // Busy, over quota, withdrawn or too slow: try the next model in the chain.
  if (status === 404 || status === 429 || status === 503 || status === 500 || /not found|no longer available|high demand|overloaded|UNAVAILABLE|RESOURCE_EXHAUSTED|quota|timed out/i.test(raw))
    return { kind: 'switch', message: 'The AI service is very busy right now. Wait a minute and try again — your work is saved.' };
  if (/fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i.test(raw))
    return { kind: 'network', message: 'Could not reach the AI service. Check the internet connection and try again.' };
  return { kind: 'other', message: 'The AI service returned an unexpected answer. Try again.' };
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: NodeJS.Timeout;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise<T>((_, rej) => {
      t = setTimeout(() => rej(new Error('timed out')), ms);
    }),
  ]);
}

type GenerateArgs = Parameters<GoogleGenAI['models']['generateContent']>[0];

/** generateContent across the model chain: skip benched models, switch on overload, retry once on network errors. */
async function call(args: Omit<GenerateArgs, 'model'>, opts: { bench?: boolean; timeoutMs?: number; models?: string[] } = {}) {
  const bench = opts.bench ?? true;
  const now = Date.now();
  const chain = opts.models ?? CHAIN;
  const order = [...chain.filter((m) => (benchedUntil.get(m) ?? 0) <= now), ...chain.filter((m) => (benchedUntil.get(m) ?? 0) > now)];
  let last: Failure = { kind: 'other', message: 'The AI service is not available right now. Try again.' };
  for (const model of order) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await withTimeout(ai().models.generateContent({ ...args, model }), opts.timeoutMs ?? 45_000);
        if (model !== lastGood) console.log(`[gemini] using ${model}`);
        lastGood = model;
        return res;
      } catch (err) {
        last = describe(err);
        console.warn(`[gemini] ${model} failed (${last.kind}): ${err instanceof Error ? err.message.slice(0, 160) : 'unknown'}`);
        if (last.kind === 'fatal') throw new AgentError(last.message);
        if (last.kind === 'network' && attempt === 0) {
          await sleep(2000);
          continue;
        }
        if (last.kind === 'switch' && bench) benchedUntil.set(model, Date.now() + COOL_DOWN_MS);
        break; // next model
      }
    }
  }
  throw new AgentError(last.message);
}

function extractJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new AgentError('The AI service returned an answer we could not read. Try again.');
  }
}

/** Ask for structured JSON that follows a JSON schema. */
export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: object;
  temperature?: number;
}): Promise<T> {
  const res = await call({
    contents: opts.prompt,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.6,
      ...THINKING,
      responseMimeType: 'application/json',
      responseJsonSchema: opts.schema,
    },
  });
  const text = res.text ?? '';
  if (!text) throw new AgentError('The AI service returned an empty answer. Try again.');
  return extractJson(text) as T;
}

export interface GroundedResult {
  text: string;
  sources: { title: string; url: string }[];
}

/**
 * Research with Google Search grounding, so claims can link to real pages.
 * If grounding is not available for the key or model, falls back to plain generation (no sources);
 * every claim then carries the "Model estimate" label instead.
 */
export async function groundedResearch(system: string, prompt: string): Promise<GroundedResult> {
  if (Date.now() >= groundingPausedUntil) {
    try {
      const res = await call(
        { contents: prompt, config: { systemInstruction: system, temperature: 0.4, ...THINKING, tools: [{ googleSearch: {} }] } },
        { bench: false, timeoutMs: 40_000, models: CHAIN.slice(0, 2) },
      );
      const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seen = new Set<string>();
      const sources: GroundedResult['sources'] = [];
      for (const c of chunks) {
        const url = c.web?.uri;
        if (!url || seen.has(url)) continue;
        seen.add(url);
        sources.push({ title: c.web?.title || new URL(url).hostname, url });
        if (sources.length >= 10) break;
      }
      return { text: res.text ?? '', sources };
    } catch (err) {
      if (err instanceof AgentError && /API key/.test(err.message)) throw err;
      groundingPausedUntil = Date.now() + 30 * 60_000;
      console.warn('[gemini] Google Search grounding unavailable (quota or busy) — paused for 30 min; claims will be model estimates');
    }
  }
  const res = await call({ contents: prompt, config: { systemInstruction: system, temperature: 0.4, ...THINKING } });
  return { text: res.text ?? '', sources: [] };
}
