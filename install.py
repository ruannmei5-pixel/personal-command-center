#!/usr/bin/env python3
"""Repair the CCFS knowledge-permission optimistic concurrency SQL in place."""
from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys

OLD_ANCHOR = 'SELECT $1,$2::jsonb,1,now() WHERE $3=0'
START = '    const result = await db.withUser(req.user.id, async c => {'
END = '    if (!result) return res.status(409)'
REPLACEMENT = '''    const result = await db.withUser(req.user.id, async c => {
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
'''

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('project', type=Path)
    parser.add_argument('--check', action='store_true')
    args=parser.parse_args()
    path=args.project/'backend/src/ai/permissionRoutes.js'
    if not path.is_file():
        sys.exit(f'ERROR: file not found: {path}')
    src=path.read_text(encoding='utf-8-sig')
    if 'An existing row can be updated only when its current revision matches.' in src:
        print('ALREADY FIXED: no changes needed')
        return
    if OLD_ANCHOR not in src or src.count(START) != 1 or src.count(END) != 1:
        sys.exit('CHECK FAILED: installed permissionRoutes.js differs from supported version. No changes made.')
    a=src.index(START)
    b=src.index(END,a)
    if b<a or OLD_ANCHOR not in src[a:b]:
        sys.exit('CHECK FAILED: unexpected SQL block. No changes made.')
    changed=src[:a]+REPLACEMENT+src[b:]
    if args.check:
        print('CHECK OK: existing permissions PUT query will be repaired; no database changes')
        return
    backups=args.project/'.ccfs-backups'/('permissions-409-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
    target=backups/'backend/src/ai/permissionRoutes.js'
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(path,target)
    path.write_text(changed,encoding='utf-8')
    print('PATCH OK:',path)
    print('Backup:', target)
    print('Restart backend 4320 to load the repaired SQL.')

if __name__=='__main__':main()
