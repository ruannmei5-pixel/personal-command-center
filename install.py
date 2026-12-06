#!/usr/bin/env python3
"""CCFS Phase 5.1 installer: safe, idempotent and backup-first."""
import argparse
import json
import shutil
from datetime import datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent
FILES = BASE / 'files'


def patch_server(text):
    imp = "import { registerAiRoutes } from './ai/routes.js';\n"
    if imp not in text:
        if "import express from 'express';" not in text:
            raise RuntimeError('backend/src/server.js: expected Express import not found')
        text = text.replace("import express from 'express';", imp + "import express from 'express';", 1)
    registration = "registerAiRoutes(app, auth, asyncRoute);\n"
    if registration not in text:
        anchor = 'app.use((err,_req,res,_next)=>'
        if anchor not in text:
            raise RuntimeError('backend/src/server.js: error handler anchor not found')
        text = text.replace(anchor, registration + anchor, 1)
    return text


def patch_shell(text):
    imp = 'const AIAssistantPage = lazy(() => import("../features/ai/AIAssistantPage.jsx"));\n'
    if imp not in text:
        anchor = 'const SettingsPage = lazy(() => import("../Settings.jsx"));'
        if anchor not in text:
            raise RuntimeError('src/app/AppShell.jsx: SettingsPage lazy import not found')
        text = text.replace(anchor, anchor + '\n' + imp.rstrip(), 1)
    if 'case "AI Assistant":' not in text:
        anchor = '      case "Settings":'
        if anchor not in text:
            raise RuntimeError('src/app/AppShell.jsx: Settings route not found')
        text = text.replace(anchor, '      case "AI Assistant":\n        return <AIAssistantPage />;\n' + anchor, 1)
    return text


def patch_package(text):
    obj = json.loads(text)
    obj.setdefault('scripts', {})['test:ai'] = 'node --test checks/ai.providers.spec.mjs'
    return json.dumps(obj, indent=2, ensure_ascii=False) + '\n'


def patch_example(text):
    marker = '# Phase 5.1 — AI provider configuration'
    if marker in text:
        return text
    return text.rstrip() + '\n\n' + '''# Phase 5.1 — AI provider configuration (server-only secrets)
# Ollama is local and disabled until explicitly enabled
CCFS_AI_OLLAMA_ENABLED=0
CCFS_AI_OLLAMA_BASE_URL=http://127.0.0.1:11434
CCFS_AI_OLLAMA_MODEL=qwen3:4b
# Cloud provider is disabled until OPENAI_API_KEY is set in backend/.env
# OPENAI_API_KEY=YOUR_SECRET_KEY_HERE
CCFS_AI_OPENAI_MODEL=gpt-4.1-mini
'''


def main():
    parser = argparse.ArgumentParser(description='CCFS Phase 5.1 AI Assistant installer')
    parser.add_argument('repo', help='CCFS project root folder')
    parser.add_argument('--check', action='store_true', help='Verify compatibility without writing files')
    args = parser.parse_args()
    root = Path(args.repo).expanduser().resolve()
    if not root.is_dir():
        parser.error(f'Project directory not found: {root}')
    patchers = {
        'backend/src/server.js': patch_server,
        'src/app/AppShell.jsx': patch_shell,
        'backend/package.json': patch_package,
        'backend/.env.example': patch_example,
    }
    outputs = {}
    for rel, transform in patchers.items():
        path = root / rel
        if not path.is_file():
            raise SystemExit(f'FAIL: missing project file: {rel}')
        outputs[rel] = transform(path.read_text(encoding='utf-8-sig'))
    for path in FILES.rglob('*'):
        if path.is_file():
            rel = path.relative_to(FILES).as_posix()
            outputs[rel] = path.read_bytes()
    # Never change existing .env, database, repository data, or installed packages.
    if args.check:
        print('CHECK OK: compatible anchor files and Phase 5.1 assets found. Nothing changed.')
        for rel in outputs: print('  ', rel)
        return
    backups = root / ('ccfs-phase51-backup-' + datetime.now().strftime('%Y%m%d-%H%M%S'))
    backups.mkdir(exist_ok=False)
    changed = 0
    for rel, content in outputs.items():
        destination = root / rel
        desired = content.encode('utf-8') if isinstance(content, str) else content
        if destination.is_file() and destination.read_bytes().lstrip(b'\xef\xbb\xbf') == desired:
            continue
        if destination.is_file():
            previous = backups / rel
            previous.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(destination, previous)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(desired)
        print('UPDATED:', rel)
        changed += 1
    if not changed:
        backups.rmdir()
        print('Already installed. No changes needed.')
    else:
        print(f'OK: {changed} files written; backups in: {backups.name}')
    print('Next: cd backend && npm run test:ai && npm run start; frontend: npm run build && npm run dev')


if __name__ == '__main__':
    main()
