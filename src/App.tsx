import { useEffect, useRef } from 'react';
import { markupHtml } from './markup.ts';
import { initAudify } from './audify-runtime.js';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Sync canonical and social URL meta tags in SPA client context
    const currentUrl = window.location.origin + window.location.pathname;
    const ensureLink = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        document.head.appendChild(el);
      }
      if (!el.getAttribute('href')) el.href = href;
    };
    const ensureMeta = (attr: 'property' | 'name', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      if (!el.getAttribute('content')) el.content = content;
    };
    ensureLink('canonical', currentUrl);
    ensureMeta('property', 'og:url', currentUrl);
    ensureMeta('name', 'twitter:url', currentUrl);

    // Initialize Swarr animations, reactive colors, 15-band EQ, lyrics engine & releases
    const cleanup = initAudify();

    return () => {
      cleanup?.();
    };
  }, []);

  return (
    <div className="relative min-h-screen">
      {/* Swarr Website Root Container */}
      <div
        ref={containerRef}
        dangerouslySetInnerHTML={{ __html: markupHtml }}
      />
    </div>
  );
}
