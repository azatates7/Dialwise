// Uygulamanın kendi adresleri (ContactLinks.kt ve MissedCalls.kt üretir). React bağımlılığı yok: Jest'te doğrudan test edilir.
import type { Prefill } from './navigation';

export type ContactLink =
  | { page: 'contact'; id: number }
  | { page: 'lookup'; key: string }
  | { page: 'edit'; id: number; prefill: Prefill }
  | { page: 'new' | 'attach'; prefill: Prefill }
  | { page: 'import' }
  | { page: 'recents' };

const FIELDS = ['name', 'phone', 'email', 'company', 'title', 'note', 'address'] as const;

export function parseContactLink(url: string | null | undefined): ContactLink | null {
  const match = /^dialwise:\/\/(\w+)(?:\/(\d+))?(?:\?(.*))?$/s.exec(url ?? '');
  if (!match) {
    return null;
  }
  const [, page, idText, query = ''] = match;
  const id = Number(idText);
  const values = new Map<string, string>();
  for (const part of query.split('&')) {
    const at = part.indexOf('=');
    try {
      values.set(part.slice(0, at), decodeURIComponent(part.slice(at + 1)));
    } catch {
      // Bozuk değer atlanır.
    }
  }
  const prefill: Prefill = {};
  for (const field of FIELDS) {
    const value = values.get(field);
    if (value) {
      prefill[field] = value;
    }
  }
  switch (page) {
    case 'contact':
      return id > 0 ? { page, id } : null;
    case 'edit':
      return id > 0 ? { page, id, prefill } : null;
    case 'lookup':
      return values.get('key') ? { page, key: values.get('key') as string } : null;
    case 'new':
    case 'attach':
      return { page, prefill };
    case 'import':
    case 'recents':
      return { page };
    default:
      return null;
  }
}
