import { z } from 'zod';
import { AiProviderError, callProvider, publicProviders } from './providers.mjs';

const messageSchema = z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) }).strict();
export const chatSchema = z.object({ provider: z.enum(['ollama', 'openai', 'openrouter', 'nvidia']), messages: z.array(messageSchema).min(1).max(12) }).strict().refine(
  value => value.messages.at(-1)?.role === 'user', { message: 'The last message must be from the user.' }
);
const limits = new Map();
function aiLimit(req, res, next) {
  const now = Date.now(); const id = req.user.id;
  // Limit token spending and expensive local compute to 12 calls per minute per signed-in account.
  const entry = limits.get(id) ?? { until: now + 60000, count: 0 };
  if (now > entry.until) { entry.until = now + 60000; entry.count = 0; }
  entry.count += 1; limits.set(id, entry);
  if (entry.count > 12) return res.status(429).json({ error: 'Too many AI requests. Try again in a minute.', code: 'ai_rate_limited' });
  next();
}
export function registerAiRoutes(app, auth, asyncRoute) {
  app.get('/api/sync/ai/providers', auth, (_req, res) => res.json({ providers: publicProviders(), contextAccess: 'disabled-in-phase-5.1' }));
  app.post('/api/sync/ai/chat', auth, aiLimit, asyncRoute(async (req, res) => {
    const validated = chatSchema.safeParse(req.body);
    if (!validated.success) return res.status(400).json({ error: 'Invalid chat request. Supply 1–12 short messages ending with a user message.', code: 'invalid_chat_request' });
    try { return res.json(await callProvider(validated.data)); }
    catch (error) {
      if (error instanceof AiProviderError) return res.status(error.status).json({ error: error.message, code: error.code });
      throw error;
    }
  }));
}
