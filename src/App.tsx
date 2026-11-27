import { useEffect, useRef, useState } from 'react';
import { markupHtml } from './markup.ts';
import { initAudify } from './audify-runtime.js';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    // Initialize Audify animations, reactive colors, 15-band EQ, lyrics engine & releases
    const cleanup = initAudify();

    // Listen for custom interactive events or copied links
    const handleCopyOrClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const link = target.closest('a') as HTMLAnchorElement | null;
      if (!link) return;

      const href = link.getAttribute('href') || '';
      if (href.startsWith('sidestore:') || href.startsWith('altstore:')) {
        navigator.clipboard?.writeText(window.location.origin + '/ios/source.json');
        setToastMessage('Copied Swarr iOS source link to clipboard!');
        setTimeout(() => setToastMessage(null), 3500);
      }
    };

    document.addEventListener('click', handleCopyOrClick);

    return () => {
      cleanup?.();
      document.removeEventListener('click', handleCopyOrClick);
    };
  }, []);

  return (
    <div className="relative min-h-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-neutral-900/95 text-white px-5 py-3 rounded-xl shadow-2xl border border-neutral-700 backdrop-blur-md transition-all animate-bounce">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Audify Website Root Container */}
      <div
        ref={containerRef}
        dangerouslySetInnerHTML={{ __html: markupHtml }}
      />
    </div>
  );
}
