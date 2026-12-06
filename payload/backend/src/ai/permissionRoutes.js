import { DEFAULT_KNOWLEDGE_PERMISSIONS, normalizeKnowledgePermissions } from './permissionPolicy.mjs';

/**
 * Persist permissions using optimistic concurrency control.
 *
 * IMPORTANT: UPDATE existing revisions before attempting an INSERT. An earlier
 * INSERT ... SELECT ... WHERE revision = 0 ON CONFLICT statement never reached
 * the conflict handler when revision > 0, so every later save returned 409.
 *
 * The caller must supply an account-scoped transactional db.withUser helper.
 */
export async function saveKnowledgePermissions(db, userId, permissions, revision) {
  return db.withUser(userId, async (client) => {
    const updated = await client.query(
      `UPDATE ccfs_ai_knowledge_permissions
          SET permissions = $2::jsonb,
              revision = revision + 1,
              updated_at = now()
        WHERE user_id = $1 AND revision = $3
        RETURNING permissions, revision`,
      [userId, JSON.stringify(permissions), revision],
    );
    if (updated.rowCount) return updated.rows[0];

    // A new account has no row yet. Only an initial revision of 0 can create it.
    if (revision !== 0) return null;
    const created = await client.query(
      `INSERT INTO ccfs_ai_knowledge_permissions
          (user_id, permissions, revision, updated_at)
        VALUES ($1, $2::jsonb, 1, now())
        ON CONFLICT (user_id) DO NOTHING
        RETURNING permissions, revision`,
      [userId, JSON.stringify(permissions)],
    );
    return created.rows[0] ?? null;
  });
}

export function registerAiPermissionRoutes(app, auth, asyncRoute, db) {
  const path = '/api/sync/ai/permissions';
  app.get(path, auth, asyncRoute(async (req, res) => {
    const result = await db.withUser(req.user.id, client => client.query(
      'SELECT permissions, revision FROM ccfs_ai_knowledge_permissions WHERE user_id=$1',
      [req.user.id],
    ));
    const row = result.rows[0];
    res.json({
      permissions: row?.permissions ?? DEFAULT_KNOWLEDGE_PERMISSIONS,
      revision: row ? Number(row.revision) : 0,
      retrievalEnabled: true,
    });
  }));

  app.put(path, auth, asyncRoute(async (req, res) => {
    let permissions;
    try { permissions = normalizeKnowledgePermissions(req.body?.permissions); }
    catch { return res.status(400).json({ error: 'Specify exactly four boolean permission fields.' }); }
    const revision = req.body?.revision;
    if (!Number.isSafeInteger(revision) || revision < 0 ||
        Object.keys(req.body).sort().join(',') !== 'permissions,revision') {
      return res.status(400).json({ error: 'Expected permissions and non-negative revision.' });
    }
    const saved = await saveKnowledgePermissions(db, req.user.id, permissions, revision);
    if (!saved) return res.status(409).json({
      error: 'Permissions changed in another browser. Click Reload to get the latest settings before saving.',
      code: 'permissions_revision_conflict',
    });
    res.json({ permissions: saved.permissions, revision: Number(saved.revision), retrievalEnabled: true });
  }));
}
