import DOMPurify from 'dompurify';
import CoinViewer from './CoinViewer';
import BookViewer from './BookViewer';
import HubDiagram from './HubDiagram';
import type { CaseStudyBlock } from '@/types';

function sanitizeHtml(html: string): string {
  if (typeof window === 'undefined') return '';
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'a', 'blockquote', 'span'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
}

interface BlockRendererProps {
  block: CaseStudyBlock;
}

function BlockContent({ block }: BlockRendererProps) {
  const d = block.data;

  switch (block.type) {
    case 'rich-text': {
      const raw = String(d.html ?? '').trim();
      // Builder collects plain text (blank line = new paragraph); convert before
      // sanitizing so paragraphs don't collapse into one blob.
      const asHtml = raw.includes('<')
        ? raw
        : raw.split(/\n\s*\n/).map((para) => `<p>${para.replace(/\n/g, '<br />')}</p>`).join('');
      return <div className="prose-invert max-w-none text-muted-text leading-relaxed [&_a]:text-cyan-accent [&_h2]:text-coolwhite [&_h3]:text-coolwhite" dangerouslySetInnerHTML={{ __html: sanitizeHtml(asHtml) }} />;
    }
    case 'single-image':
      return d.src ? <img src={String(d.src)} alt={String(d.alt ?? '')} loading="lazy" className="rounded-2xl w-full" /> : null;
    case 'multiple-images':
    case 'image-gallery':
    case 'masonry-gallery':
      return (
        <div className={block.type === 'masonry-gallery' ? 'columns-2 md:columns-3 gap-4' : 'grid grid-cols-2 md:grid-cols-3 gap-4'}>
          {((d.images as string[]) ?? []).map((img, i) => (
            <img key={i} src={img} alt={String(d.alt ?? '')} loading="lazy" className="rounded-xl w-full mb-4 break-inside-avoid" />
          ))}
        </div>
      );
    case 'image-slider':
      return (
        <div className="flex gap-3 overflow-x-auto pb-3 snap-x">
          {((d.images as string[]) ?? []).map((img, i) => (
            <img key={i} src={img} alt="" loading="lazy" className="snap-center shrink-0 w-[80%] md:w-[45%] rounded-xl object-cover aspect-video" />
          ))}
        </div>
      );
    case 'video-player':
      return d.src ? (
        <video src={String(d.src)} controls className="w-full rounded-2xl aspect-video bg-black" preload="metadata" />
      ) : null;
    case 'pdf-viewer':
      return d.src ? (
        <object data={String(d.src)} type="application/pdf" className="w-full rounded-2xl bg-surface" style={{ height: 600 }}>
          <p className="p-6 text-muted-text">PDF preview unavailable. <a href={String(d.src)} className="text-cyan-accent" target="_blank" rel="noopener noreferrer">Download instead.</a></p>
        </object>
      ) : null;
    case 'coin-viewer':
      return <CoinViewer images={(d.images as string[]) ?? []} />;
    case 'book-viewer':
      return <BookViewer images={(d.images as string[]) ?? []} />;
    case 'hub-diagram':
      return <HubDiagram />;
    case 'statistics':
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {((d.items as { label: string; value: string }[]) ?? []).map((s, i) => (
            <div key={i} className="card-surface p-5 text-center">
              <p className="font-display text-2xl font-bold text-cyan-accent">{s.value}</p>
              <p className="mt-1 text-xs text-muted-text">{s.label}</p>
            </div>
          ))}
        </div>
      );
    case 'html-embed':
      return (
        <iframe
          title="Embedded content"
          sandbox="allow-scripts"
          srcDoc={`<!DOCTYPE html><html><body style="margin:0;background:transparent;font-family:sans-serif;color:#f1f0ff">${String(d.html ?? '').replace(/<script/g, '&lt;script')}</body></html>`}
          className="w-full rounded-2xl border border-white/10"
          style={{ height: Number(d.height ?? 320) }}
        />
      );
    case 'spacer':
      return <div style={{ height: Number(d.height ?? 48) }} />;
    case 'divider':
      return <hr className="border-white/10" style={{ margin: `${Number(d.margin ?? 24)}px 0` }} />;
    default:
      return null;
  }
}

export default function BlockRenderer({ block }: BlockRendererProps) {
  return (
    <section className="my-8" data-block-type={block.type}>
      <BlockContent block={block} />
    </section>
  );
}
