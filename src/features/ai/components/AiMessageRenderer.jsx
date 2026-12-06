import { isValidElement, useEffect, useId, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { renderSafeMermaidSvg } from './mermaidSafety.mjs';
import { TopologyZoomViewer, ZoomableMarkdownImage } from './TopologyZoomViewer.jsx';

// Never enable raw HTML in model-generated Markdown. ReactMarkdown escapes it by default.
// Mermaid output is rendered only for fenced `mermaid` code blocks.
let mermaidSingleton;
async function getMermaid() {
  if (!mermaidSingleton) {
    mermaidSingleton = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        suppressErrorRendering: true,
        securityLevel: 'strict',
        theme: 'dark',
        flowchart: { htmlLabels: false, useMaxWidth: true },
        maxTextSize: 12000,
      });
      return mermaid;
    });
  }
  return mermaidSingleton;
}

function MermaidDiagram({ code }) {
  const ref = useRef(null);
  const stableId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const [state, setState] = useState('loading');
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const host = ref.current;
    if (!host) return undefined;
    host.replaceChildren();
    setState('loading');
    if (code.length > 12000) {
      setState('invalid');
      return undefined;
    }
    (async () => {
      try {
        const mermaid = await getMermaid();
        // Mermaid does not need access to network, API keys or user data.
        const svg = await renderSafeMermaidSvg(mermaid, code, `ccfs_${stableId}`);
        if (!svg) {
          if (active) setState('invalid');
          return;
        }
        if (!active || !ref.current) return;
        // Mermaid's own sanitizer is enabled by securityLevel: 'strict'.
        ref.current.innerHTML = svg;
        setState('ready');
      } catch {
        if (active) setState('invalid');
      }
    })();
    return () => { active = false; host.replaceChildren(); };
  }, [code, stableId]);

  return <div className="ccfs-ai-diagram">
    <div className="ccfs-ai-diagram-heading">Network diagram <span>Mermaid</span></div>
    {state === 'ready' && <button type="button" className="ccfs-ai-zoom-diagram" onClick={() => setZoomOpen(true)}>Perbesar diagram</button>}
    {state === 'loading' && <p role="status">Membuat diagram…</p>}
    {state === 'invalid' && <p role="alert">Diagram tidak dapat ditampilkan. Kode diagram tersedia di bawah.</p>}
    <div ref={ref} className="ccfs-ai-diagram-canvas" aria-label="Diagram topologi" />
    <TopologyZoomViewer open={zoomOpen && state === 'ready'} onClose={() => setZoomOpen(false)} sourceRef={ref} title="Diagram topologi jaringan" />
    {state === 'invalid' && <pre className="ccfs-ai-code"><code>{code}</code></pre>}
  </div>;
}

function FencedCode({ children }) {
  const element = isValidElement(children) ? children : null;
  const language = String(element?.props?.className || '').match(/language-([\w-]+)/)?.[1];
  const code = element ? String(element.props.children ?? '').replace(/\n$/, '') : String(children ?? '');
  if (language === 'mermaid') return <MermaidDiagram code={code} />;
  return <pre className="ccfs-ai-code"><code>{code}</code></pre>;
}

export default function AiMessageRenderer({ content }) {
  return <div className="ccfs-ai-markdown">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      components={{
        pre: FencedCode,
        code: ({ children, className }) => <code className={className || 'ccfs-ai-inline-code'}>{children}</code>,
        table: ({ children }) => <div className="ccfs-ai-table-scroll"><table>{children}</table></div>,
        img: ({ src, alt, ...props }) => <ZoomableMarkdownImage src={src} alt={alt} {...props} />,
        a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer nofollow">{children}</a>,
      }}
    >{content}</ReactMarkdown>
  </div>;
}
