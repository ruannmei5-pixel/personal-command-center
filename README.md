# CCFS Phase 5.2 — Markdown, Table & Network Diagram Rendering

This package adds **presentation only** to the existing Phase 5.1 AI Assistant. It keeps OpenRouter/NVIDIA/Ollama/OpenAI provider selection and backend authorization unchanged.

## Includes

- `src/features/ai/components/AiMessageRenderer.jsx` — safe Markdown renderer with GFM tables and `mermaid` fenced block diagrams.
- `src/features/ai/ai-renderer.css` — scoped styles.
- `install.py` — non-destructive, idempotent installer that modifies only the AI chat display and backend system formatting instructions. Existing files are backed up **outside the Git repository**.

## Install (Windows PowerShell)

Extract this ZIP and run from the extracted `ccfs-phase5-2-renderer` folder:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm install react-markdown remark-gfm mermaid
npm run build
npm run lint
npm test
```

Restart backend in a separate terminal, because system prompt changed:

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run test:ai
npm run start
```

Now refresh CCFS AI Assistant and ask:

- `Jelaskan router dengan istilah penting dicetak tebal.`
- `Buat tabel perbedaan router dan switch.`
- `Gambarkan topologi sederhana 1 router, 1 switch, 2 PC dalam diagram Mermaid.`

## Security, limitations

- Model-generated raw HTML is not rendered (`skipHtml`).
- Mermaid is rendered with `securityLevel: 'strict'` and labels cannot include HTML; no remote images are fetched by this feature.
- A diagram is generated only if the AI emits a fenced `mermaid` code block. Mermaid is a diagram rendered as SVG by your browser, not a generated photograph.
- User prompts are still displayed as plain text; only assistant answers are rendered as Markdown.
- Does not implement persistent chat sessions. That is a later phase.
- If a diagram has syntax errors it falls back to showing the original code.
- Do not commit secrets from `backend/.env`.
