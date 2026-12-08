// A proofreader's pencil mark drawn around a word with rough-notation (MIT, Preet Shihn). The pattern (annotate on
// layout, draw once, remove on unmount) follows Magic UI's Text Highlighter (MIT). The page credits both.
// The mark's SVG is inserted next to the word inside a positioned parent, so it moves with the word when the text
// reflows; rough-notation redraws it by itself when the word's own box changes size.
import React, { useLayoutEffect, useRef } from 'react';
import { annotate } from 'rough-notation';

export function Pencil({ children, type = 'underline', color = '#c63d2a', strokeWidth = 1.6, padding = 2, delay = 0, animate = true, className = '' }) {
  const ref = useRef(null);
  // how the first stroke is drawn is read once, when the mark is made; it never redraws a mark by itself
  const first = useRef({ delay, animate });
  first.current = { delay, animate };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const { delay: wait, animate: moving } = first.current;
    const still = !moving || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = type === 'circle' ? 560 : 380;
    const mark = annotate(el, { type, color, strokeWidth, padding, iterations: type === 'circle' ? 1 : 2, animate: !still, animationDuration: duration });
    const timer = setTimeout(() => mark.show(), still ? 0 : wait);
    // later redraws (a reflow) should not replay the stroke
    const settle = setTimeout(() => { mark.animate = false; }, (still ? 0 : wait) + duration + 50);
    return () => {
      clearTimeout(timer);
      clearTimeout(settle);
      mark.remove();
    };
  }, [type, color, strokeWidth, padding]);
  return <span ref={ref} className={`pencil ${className}`}>{children}</span>;
}
