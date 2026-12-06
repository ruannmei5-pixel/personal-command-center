import { DEFAULT_KNOWLEDGE_PERMISSIONS, normalizeKnowledgePermissions } from './permissionPolicy.mjs';

export function registerAiPermissionRoutes(app, auth, asyncRoute, db) {
  // These endpoints only manage per-account opt-in flags. Chat does not retrieve sources yet.
  app.get('/api/sync/ai/permissions', auth, asyncRoute(async (req, res) => {
    const result = await db.withUser(req.user.id, c => c.query(
      'SELECT permissions, revision FROM ccfs_ai_knowledge_permissions WHERE user_id=$1', [req.user.id]
    ));
    const row = result.rows[0];
    res.json({permissions: row?.permissions ?? DEFAULT_KNOWLEDGE_PERMISSIONS, revision: row ? Number(row.revision) : 0, retrievalEnabled: false});
  }));
  app.put('/api/sync/ai/permissions', auth, asyncRoute(async (req, res) => {
    let permissions;
    try { permissions = normalizeKnowledgePermissions(req.body?.permissions); }
    catch { return res.status(400).json({error:'Specify exactly four boolean permission fields.'}); }
    if (!Number.isSafeInteger(req.body?.revision) || req.body.revision < 0 || Object.keys(req.body).sort().join(',') !== 'permissions,revision') {
      return res.status(400).json({error:'Expected permissions and non-negative revision.'});
    }
    const result = await db.withUser(req.user.id, async c => {
      const params = [req.user.id, JSON.stringify(permissions), req.body.revision];
      // An existing row can be updated only when its current revision matches.
      const updated = await c.query(
        `UPDATE ccfs_ai_knowledge_permissions
         SET permissions=$2::jsonb,revision=revision+1,updated_at=now()
         WHERE user_id=$1 AND revision=$3
         RETURNING permissions,revision`, params
      );
      if (updated.rowCount) return updated.rows[0];
      // Only the first save (revision=0) may create a new row.
      // ON CONFLICT DO NOTHING preserves concurrent changes.
      if (req.body.revision !== 0) return null;
      const inserted = await c.query(
        `INSERT INTO ccfs_ai_knowledge_permissions(user_id,permissions,revision,updated_at)
         VALUES($1,$2::jsonb,1,now())
         ON CONFLICT(user_id) DO NOTHING
         RETURNING permissions,revision`, [req.user.id, JSON.stringify(permissions)]
      );
      return inserted.rows[0] ?? null;
    });
    if (!result) return res.status(409).json({error:'Permissions changed in another browser. Refresh before saving.'});
    return res.json({permissions:result.permissions,revision:Number(result.revision),retrievalEnabled:false});
  }));
}
