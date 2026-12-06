// CCFS_PHASE_5_4_3: Permit approved config excerpts through existing server-side validation.
// CCFS_PHASE_5_4_4 — source review and attachment receipts
import { z } from 'zod';
import { approveContext, contextMessage } from './retrieval.mjs';
const contextSchema = z.object({consent:z.literal(true),items:z.array(z.object({collection:z.enum(['tasks','notes','configs']),recordId:z.string().min(1).max(120),digest:z.string().regex(/^[a-f0-9]{64}$/)}).strict()).min(1).max(3)}).strict();
import { AiProviderError, callProvider, publicProviders } from './providers.mjs';

const messageSchema = z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000) }).strict();
export const chatSchema = z.object({ provider: z.enum(['ollama', 'openai', 'openrouter', 'nvidia']), messages: z.array(messageSchema).min(1).max(12), context: contextSchema.optional() }).strict().refine(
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
export function registerAiRoutes(app, auth, asyncRoute, db) {
  app.get('/api/sync/ai/providers', auth, (_req, res) => res.json({ providers: publicProviders(), contextAccess: 'disabled-in-phase-5.1' }));
  app.post('/api/sync/ai/chat', auth, aiLimit, asyncRoute(async (req, res) => {
    const validated = chatSchema.safeParse(req.body);
    if (!validated.success) return res.status(400).json({ error: 'Invalid chat request. Supply 1–12 short messages ending with a user message.', code: 'invalid_chat_request' });
    try {
      let messages = validated.data.messages;
      let approvedSources = [];
      if (validated.data.context) {
        approvedSources = await approveContext(db, req.user.id, validated.data.context);
        messages = [...messages.slice(0,-1), {role:'user',content:contextMessage(approvedSources)},messages.at(-1)];
      }
      const reply = await callProvider({provider:validated.data.provider,messages});
      // Server-verified attachment receipt, not a claim that the model used every source.
      return res.json({...reply, contextSentToProvider: approvedSources.length > 0, contextSources: approvedSources.map((source, i) => ({ index: i + 1, collection: source.collection, recordId: source.recordId, title: source.title }))});
    }
    catch (error) {
      if (error instanceof AiProviderError) return res.status(error.status).json({ error: error.message, code: error.code });
      if (error?.status && [400,403,409].includes(error.status)) return res.status(error.status).json({error:error.message,code:'invalid_context'});
      throw error;
    }
  }));
}
