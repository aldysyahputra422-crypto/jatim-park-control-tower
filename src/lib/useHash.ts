import { useEffect, useState } from 'react';

export function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash || '#/live');
  useEffect(() => {
    const on = () => setHash(window.location.hash || '#/live');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}
