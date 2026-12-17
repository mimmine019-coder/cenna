import { useEffect, useState } from 'react';
import { api } from './api';
import type { SiteContent } from '../types';

let cached: SiteContent | null = null;

/** Public site copy, fetched once per session with a shared cache. */
export function useSiteContent(): { content: SiteContent | null; error: string | null } {
  const [content, setContent] = useState<SiteContent | null>(cached);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cached) return;
    let active = true;
    api
      .get<{ content: SiteContent }>('/content')
      .then((response) => {
        cached = response.content;
        if (active) setContent(response.content);
      })
      .catch(() => {
        if (active) setError('Không tải được nội dung website.');
      });
    return () => {
      active = false;
    };
  }, []);

  return { content, error };
}
