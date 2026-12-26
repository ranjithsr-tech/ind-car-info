import { useEffect } from 'react';
import { APP_NAME } from '@/constants';

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

/** Sets document title, meta description, Open Graph tags and canonical URL. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const full = title ? `${title} | ${APP_NAME}` : APP_NAME;
    document.title = full;
    setMeta('description', description);
    setMeta('og:title', full, 'property');
    setMeta('og:description', description, 'property');
    setCanonical(window.location.origin + window.location.pathname);
  }, [title, description]);
}
