import { z } from 'zod';
import { PROVIDER_IDS } from './providers.mjs';

const providerSchema = z.enum(PROVIDER_IDS);
const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
}).strict();
export const createSchema = z.object({ provider: providerSchema }).strict();
export const patchSchema = z.object({
  revision: z.number().int().min(0),
  title: z.string().trim().min(1).max(100),
  provider: providerSchema,
  messages: z.array(messageSchema).max(100),
}).strict();
const uuid = z.uuid();
const limit = 50;

export function registerAiHistoryRoutes(app, auth, asyncRoute, db) {
  const base = '/api/sync/ai/conversations';
  app.get(base, auth, asyncRoute(async (req, res) => {
    const result = await db.withUser(req.user.id, c => c.query(
      `SELECT id,title,provider,revision,created_at,updated_at,
       jsonb_array_length(messages) AS message_count
       FROM ccfs_ai_conversations WHERE user_id=$1
       ORDER BY updated_at DESC,id DESC LIMIT $2`, [req.user.id, limit]
    ));
    res.json({ conversations: result.rows });
  }));

  app.post(base, auth, asyncRoute(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid conversation provider' });
    const result = await db.withUser(req.user.id, async c => {
      const count = await c.query('SELECT COUNT(*)::integer AS n FROM ccfs_ai_conversations WHERE user_id=$1', [req.user.id]);
      if (count.rows[0].n >= limit) return null;
      return c.query('INSERT INTO ccfs_ai_conversations(user_id,provider) VALUES($1,$2) RETURNING *', [req.user.id, parsed.data.provider]);
    });
    if (!result) return res.status(409).json({ error: `Maximum ${limit} conversations. Delete an old conversation to create another.` });
    res.status(201).json({ conversation: result.rows[0] });
  }));

  app.get(`${base}/:id`, auth, asyncRoute(async (req, res) => {
    if (!uuid.safeParse(req.params.id).success) return res.status(400).json({ error: 'Invalid conversation ID' });
    const result = await db.withUser(req.user.id, c => c.query(
      'SELECT * FROM ccfs_ai_conversations WHERE user_id=$1 AND id=$2', [req.user.id, req.params.id]
    ));
    if (!result.rowCount) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ conversation: result.rows[0] });
  }));

  app.put(`${base}/:id`, auth, asyncRoute(async (req, res) => {
    if (!uuid.safeParse(req.params.id).success) return res.status(400).json({ error: 'Invalid conversation ID' });
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid conversation update (max 100 messages, 4000 characters each)' });
    const { revision, title, provider, messages } = parsed.data;
    const result = await db.withUser(req.user.id, c => c.query(
      `UPDATE ccfs_ai_conversations SET title=$3,provider=$4,messages=$5::jsonb,
       revision=revision+1,updated_at=now()
       WHERE user_id=$1 AND id=$2 AND revision=$6 RETURNING *`,
      [req.user.id,req.params.id,title,provider,JSON.stringify(messages),revision]
    ));
    if (result.rowCount) return res.json({ conversation: result.rows[0] });
    const exists = await db.withUser(req.user.id, c => c.query('SELECT 1 FROM ccfs_ai_conversations WHERE user_id=$1 AND id=$2', [req.user.id,req.params.id]));
    return res.status(exists.rowCount ? 409 : 404).json({ error: exists.rowCount ? 'This conversation changed in another browser. Reload it before editing.' : 'Conversation not found', code: exists.rowCount ? 'revision_conflict' : 'not_found' });
  }));

  app.delete(`${base}/:id`, auth, asyncRoute(async (req, res) => {
    if (!uuid.safeParse(req.params.id).success) return res.status(400).json({ error: 'Invalid conversation ID' });
    const result = await db.withUser(req.user.id, c => c.query('DELETE FROM ccfs_ai_conversations WHERE user_id=$1 AND id=$2 RETURNING id', [req.user.id,req.params.id]));
    if (!result.rowCount) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ deleted: true });
  }));
}
