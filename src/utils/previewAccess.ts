import { LOCALSTORAGE_KEYS, PREVIEW_PARAM } from '@/constants';

/**
 * Decides whether this visitor may see the full site while "coming soon" is on.
 * `?show=true` grants and remembers access; `?show=false` revokes it.
 * This is a convenience gate, not security: the code and data are public.
 */
export function resolvePreviewAccess(search: string, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage): boolean {
  const value = new URLSearchParams(search).get(PREVIEW_PARAM)?.toLowerCase();
  try {
    if (value === 'true') storage.setItem(LOCALSTORAGE_KEYS.PREVIEW_ACCESS, '1');
    else if (value === 'false') storage.removeItem(LOCALSTORAGE_KEYS.PREVIEW_ACCESS);
    return storage.getItem(LOCALSTORAGE_KEYS.PREVIEW_ACCESS) === '1';
  } catch {
    // Storage disabled: fall back to the query param alone.
    return value === 'true';
  }
}
