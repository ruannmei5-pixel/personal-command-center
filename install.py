from pathlib import Path
from datetime import datetime
import argparse
import shutil
import sys

p = argparse.ArgumentParser(description='CCFS NVIDIA AI provider test fix')
p.add_argument('project_root', help='Path to CCFS project root')
p.add_argument('--check', action='store_true', help='Validate project without modifying files')
a = p.parse_args()
root = Path(a.project_root).expanduser().resolve()
target = root / 'backend' / 'checks' / 'ai.providers.spec.mjs'
provider = root / 'backend' / 'src' / 'ai' / 'providers.mjs'
source = Path(__file__).with_name('ai.providers.spec.mjs')
if not target.is_file() or not provider.is_file():
    sys.exit('ERROR: CCFS backend not found, or Phase 5.1 is not installed. Check project path.')
code = provider.read_text(encoding='utf-8-sig')
for item in ['openrouter', 'nvidia', 'CCFS_AI_NVIDIA_MODEL']:
    if item not in code:
        sys.exit(f'ERROR: backend/src/ai/providers.mjs does not include {item}. Install cloud provider patch first.')
if a.check:
    print('CHECK OK: project and four-provider backend detected. No files changed.')
else:
    new = source.read_bytes()
    if target.read_bytes() == new:
        print('ALREADY INSTALLED: tests are up to date.')
    else:
        backup = target.with_name(target.name + '.' + datetime.now().strftime('%Y%m%d-%H%M%S') + '.bak')
        shutil.copy2(target, backup)
        target.write_bytes(new)
        print(f'INSTALLED: {target.relative_to(root)}')
        print(f'BACKUP: {backup.name}')
    print('NEXT: Edit backend/.env locally to set CCFS_AI_NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b')
    print('NEXT: cd backend && npm run test:ai')
