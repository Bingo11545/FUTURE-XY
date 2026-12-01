import { useEffect } from 'react';

export function usePageMeta(title) {
  useEffect(() => {
    document.title = title ? `${title} — FUTURE XY Admin` : 'FUTURE XY Admin';
  }, [title]);
}
