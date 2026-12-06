import crypto from 'node:crypto';

function bool(v: string | undefined) {
  return v === 'true' || v === '1';
}

const generatedSecret = crypto.randomBytes(48).toString('hex');

export const config = {
  port: Number(process.env.PORT ?? 8787),
  dbPath: process.env.DB_PATH ?? './data/cofound.db',
  geminiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
  /** Tried in order when the preferred model is busy (503), withdrawn (404) or too slow. Override with GEMINI_FALLBACK_MODELS=a,b,c */
  geminiFallbackModels: (process.env.GEMINI_FALLBACK_MODELS?.trim() || 'gemini-3.1-flash-lite,gemini-3.5-flash,gemini-flash-latest,gemini-flash-lite-latest')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean),
  mockStepMs: Number(process.env.MOCK_STEP_MS ?? 1600),
  jwtSecret: process.env.JWT_SECRET?.trim() || generatedSecret,
  jwtSecretIsGenerated: !process.env.JWT_SECRET?.trim(),
  isProd: process.env.NODE_ENV === 'production',
  get aiMode(): 'gemini' | 'mock' {
    return this.geminiKey && !bool(process.env.AI_MOCK) ? 'gemini' : 'mock';
  },
};
