"""CCFS 5.2 Markdown/diagram UI patch. Safe re-run; no secrets or data migration."""
from pathlib import Path
from datetime import datetime
import shutil
import sys

HERE = Path(__file__).resolve().parent
if len(sys.argv) < 2:
    raise SystemExit('Usage: py install.py "D:\\Projects\\Command Center\\command-center" [--check]')
root = Path(sys.argv[1]).resolve()
check = '--check' in sys.argv[2:]
page = root / 'src/features/ai/AIAssistantPage.jsx'
css = root / 'src/features/ai/ai-assistant.css'
provider = root / 'backend/src/ai/providers.mjs'
package = root / 'package.json'
for path in (page, css, provider, package):
    if not path.is_file():
        raise SystemExit(f'MISSING: {path}. No modifications made.')
p = page.read_text(encoding='utf-8-sig')
b = provider.read_text(encoding='utf-8-sig')
if '<p>{message.content}</p>' not in p and '<AiMessageRenderer content={message.content} />' not in p:
    raise SystemExit('Unknown chat bubble markup. No files changed.')
if 'const SYSTEM_INSTRUCTION = ' not in b:
    raise SystemExit('Missing original AI system prompt. No files changed.')
if '"react-markdown"' not in package.read_text(encoding='utf-8-sig'):
    print('NOTE: npm install react-markdown remark-gfm mermaid must be run after install.')

if "import AiMessageRenderer from './components/AiMessageRenderer.jsx';" not in p:
    p = p.replace("import './ai-assistant.css';", "import './ai-assistant.css';\nimport './ai-renderer.css';\nimport AiMessageRenderer from './components/AiMessageRenderer.jsx';", 1)
    if "import AiMessageRenderer" not in p:
        raise SystemExit('Could not locate AI page imports. No files changed.')
# Only assistant messages are interpreted as Markdown, not user prompts.
if '<AiMessageRenderer content={message.content} />' not in p:
    p = p.replace('<p>{message.content}</p>', "{message.role === 'assistant' ? <AiMessageRenderer content={message.content} /> : <p>{message.content}</p>}")

# Preserve every existing security/privacy instruction in the original constant.
# Add formatting instructions to the original string, not a second competing system prompt.
marker = "const SYSTEM_INSTRUCTION = "
if 'CCFS_FORMATTING_PHASE_5_2' not in b:
    start = b.index(marker)
    end = b.find('\n', start)
    if end < 0:
        raise SystemExit('Cannot locate system prompt boundary. No files changed.')
    old = b[start:end]
    if not old.endswith(';'):
        raise SystemExit('Unexpected system prompt format. No files changed.')
    appendix = '''
// CCFS_FORMATTING_PHASE_5_2 — presentation only; existing privacy/safety instructions remain.
const CCFS_FORMATTING_PHASE_5_2 = [
  'Format responses using Markdown. Use **bold** for important terms and ordered lists for steps.',
  'For comparison requests provide a GitHub-Flavored Markdown table with a header row.',
  'When asked for a simple network topology, include a small Mermaid flowchart in a fenced ```mermaid code block, followed by a short explanation.',
  'Prefer flowchart TD or LR with plain node labels; keep the diagram under 15 nodes.',
  'Do not claim any diagram is a real discovered topology; it is an illustrative example unless the user supplied the details.',
].join(' ');
'''
    # Preserve original original prompt and append formatting via += compatible with const? replace with new const binding.
    b = b[:start] + appendix + old[:-1] + ' + " " + CCFS_FORMATTING_PHASE_5_2;\n' + b[end + 1:]

assets = {
    page: p,
    provider: b,
    root / 'src/features/ai/ai-renderer.css': (HERE / 'files/src/features/ai/ai-renderer.css').read_text(encoding='utf-8'),
    root / 'src/features/ai/components/AiMessageRenderer.jsx': (HERE / 'files/src/features/ai/components/AiMessageRenderer.jsx').read_text(encoding='utf-8'),
}
changes = {path: content for path, content in assets.items() if not path.is_file() or path.read_text(encoding='utf-8-sig') != content}
print('Detected changes:', ', '.join(str(path.relative_to(root)) for path in changes) or 'none')
if check:
    print('CHECK OK — no files changed.')
    raise SystemExit(0)
backup = root.parent / ('ccfs-phase5-2-backup-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
for path, content in changes.items():
    if path.exists():
        original = backup / path.relative_to(root)
        original.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, original)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding='utf-8')
    print('UPDATED', path.relative_to(root))
print('INSTALL OK. Backup:', backup if any(path.exists() for path in (backup / 'src', backup / 'backend')) else 'No existing files needed backup')
print('NEXT: npm install react-markdown remark-gfm mermaid && npm run build')
