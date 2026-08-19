import { useEffect, useRef } from 'react';

/**
 * Adds `.is-in` to elements carrying `data-reveal` or `data-lm` when they
 * enter the viewport. The reveal styles live in index.css; this hook powers
 * the restrained reveals used across the public pages.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = () => root.querySelectorAll('[data-reveal], [data-lm]');
    if (typeof IntersectionObserver === 'undefined') {
      targets().forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    targets().forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return ref;
}