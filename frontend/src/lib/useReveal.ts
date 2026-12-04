import {useEffect, useRef} from 'react';

/**
 * Marks the element `is-visible` the first time it scrolls into view, which starts the
 * `.reveal-group` fade-up in index.css. Put `className="reveal-group"` on the same element.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-visible');
          observer.disconnect();
        }
      },
      {threshold: 0.15}
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}
