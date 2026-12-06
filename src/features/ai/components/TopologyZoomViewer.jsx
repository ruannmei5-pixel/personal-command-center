import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import './topology-zoom.css';

const clampZoom = value => Math.min(4, Math.max(0.5, Math.round(value * 100) / 100));

/**
 * Modal only appears after a deliberate click. For Mermaid, SVG comes from the
 * existing strict-mode renderer and is cloned as DOM, not reparsed as HTML.
 */
export function TopologyZoomViewer({ open, onClose, sourceRef, imageSrc, imageAlt = '', title = 'Topologi jaringan' }) {
  const [zoom, setZoom] = useState(1);
  const closeRef = useRef(null);
  const cloneHostRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setZoom(1);
    const prevFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = event => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus instanceof HTMLElement && prevFocus.isConnected) prevFocus.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !sourceRef || !cloneHostRef.current) return undefined;
    const host = cloneHostRef.current;
    host.replaceChildren();
    const sourceSvg = sourceRef.current?.querySelector('svg');
    if (sourceSvg) {
      const clonedSvg = sourceSvg.cloneNode(true);
      clonedSvg.removeAttribute('width');
      clonedSvg.removeAttribute('height');
      clonedSvg.style.maxWidth = 'none';
      clonedSvg.style.width = '100%';
      clonedSvg.style.height = 'auto';
      host.appendChild(clonedSvg);
    }
    return () => host.replaceChildren();
  }, [open, sourceRef]);

  if (!open) return null;
  return createPortal(
    <div className="ccfs-topology-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={title} className="ccfs-topology-modal">
        <header className="ccfs-topology-toolbar">
          <strong><Maximize2 size={17} /> {title}</strong>
          <div className="ccfs-topology-actions">
            <button type="button" onClick={() => setZoom(z => clampZoom(z - 0.25))} disabled={zoom <= 0.5} aria-label="Perkecil"><Minus size={17}/></button>
            <span aria-live="polite">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom(z => clampZoom(z + 0.25))} disabled={zoom >= 4} aria-label="Perbesar"><Plus size={17}/></button>
            <button type="button" onClick={() => setZoom(1)} aria-label="Reset zoom"><RotateCcw size={17}/></button>
            <button type="button" ref={closeRef} onClick={onClose} aria-label="Tutup viewer"><X size={18}/></button>
          </div>
        </header>
        <div className="ccfs-topology-scroll" tabIndex={0} aria-label="Geser untuk melihat bagian lain topologi">
          <div className="ccfs-topology-stage" style={{ '--ccfs-topology-zoom': zoom }}>
            {imageSrc ? <img src={imageSrc} alt={imageAlt} draggable="false" /> : <div ref={cloneHostRef} className="ccfs-topology-svg" />}
          </div>
        </div>
        <footer className="ccfs-topology-footer">Gunakan + / − untuk zoom, lalu gulir untuk melihat bagian lain. Tekan Esc untuk menutup.</footer>
      </section>
    </div>, document.body,
  );
}

export function ZoomableMarkdownImage({ src, alt = '', ...props }) {
  const [open, setOpen] = useState(false);
  if (typeof src !== 'string' || !src) return null;
  return <>
    <span className="ccfs-ai-zoomable-image" role="button" tabIndex={0} aria-label={`Perbesar gambar ${alt || 'topologi'}`}
      onClick={event => { event.preventDefault(); event.stopPropagation(); setOpen(true); }}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setOpen(true); } }}>
      <img {...props} src={src} alt={alt} loading="lazy" />
      <span className="ccfs-ai-zoom-hint"><Maximize2 size={13}/> Klik untuk perbesar</span>
    </span>
    <TopologyZoomViewer open={open} onClose={() => setOpen(false)} imageSrc={src} imageAlt={alt} title={alt || 'Gambar topologi'} />
  </>;
}
