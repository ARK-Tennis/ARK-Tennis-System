import { useEffect } from 'react';

function setTag(selector, create, attrs) {
  let el = document.head.querySelector(selector);
  const existed = !!el;
  if (!el) { el = document.createElement(create); document.head.appendChild(el); }
  const before = {};
  Object.keys(attrs).forEach((k) => { before[k] = el.getAttribute(k); el.setAttribute(k, attrs[k]); });
  return () => { if (!existed) el.remove(); else Object.keys(before).forEach((k) => (before[k] === null ? el.removeAttribute(k) : el.setAttribute(k, before[k]))); };
}

/**
 * Makes a page installable to the iPhone home screen as its own app: its own name, icon and
 * full-screen window. `kind` is 'calendar' or 'admin' (matches the files in /public).
 */
export default function useAppShell(kind, title) {
  useEffect(() => {
    const oldTitle = document.title;
    document.title = title;
    const undo = [
      setTag('link[rel="manifest"]', 'link', { rel: 'manifest', href: `/manifest-${kind}.webmanifest` }),
      setTag('link[rel="apple-touch-icon"]', 'link', { rel: 'apple-touch-icon', href: `/icon-${kind}-180.png` }),
      setTag('meta[name="apple-mobile-web-app-capable"]', 'meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }),
      setTag('meta[name="mobile-web-app-capable"]', 'meta', { name: 'mobile-web-app-capable', content: 'yes' }),
      setTag('meta[name="apple-mobile-web-app-title"]', 'meta', { name: 'apple-mobile-web-app-title', content: title }),
      setTag('meta[name="apple-mobile-web-app-status-bar-style"]', 'meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' }),
      setTag('meta[name="theme-color"]', 'meta', { name: 'theme-color', content: '#1b3a2e' }),
    ];
    return () => { document.title = oldTitle; undo.forEach((u) => u()); };
  }, [kind, title]);
}
