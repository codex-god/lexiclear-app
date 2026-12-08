// The app shell's behaviour, wired to the plain HTML sidebar in index.html: the active section follows the scroll
// and a glow glides to it, a chosen section's card flashes once, and on a phone the menu button opens the sidebar.
import { useEffect } from 'react';

export const isNarrow = () => window.matchMedia('(max-width: 900px)').matches;

export function setMenu(open) {
  document.body.classList.toggle('nav-open', open);
  const btn = document.querySelector('.side__menu');
  if (btn) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
  }
}

export function useShell() {
  useEffect(() => {
    const links = [...document.querySelectorAll('.nav__item[data-nav]')];
    const glow = document.querySelector('.nav__glow');
    const menu = document.querySelector('.side__menu');
    let current = -1;
    let frame = 0;
    let preferred = -1;     // the section last chosen in the nav wins a tie (Reader and Compare sit side by side)
    let lockUntil = 0;      // while the page glides to a chosen section, the scroll does not move the glow
    const place = i => {
      const a = links[i];
      if (!a || !glow) return;
      glow.style.setProperty('--y', `${a.offsetTop}px`);
      glow.style.height = `${a.offsetHeight}px`;
      glow.classList.add('is-on');
    };
    const activate = i => {
      if (i === current) return;
      current = i;
      links.forEach((a, j) => { if (j === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      place(i);
    };
    const pick = () => {
      frame = 0;
      if (performance.now() < lockUntil) return;
      const line = window.innerHeight * 0.36;
      let best = 0, bestTop = -Infinity;
      links.forEach((a, i) => {
        const el = document.getElementById(a.dataset.nav);
        if (!el) return;
        const top = el.getBoundingClientRect().top;
        if (top > line) return;
        if (top > bestTop + 2 || (Math.abs(top - bestTop) <= 2 && i === preferred)) { best = i; bestTop = top; }
      });
      // at the very end of the page the last section is the one being read, unless one was just chosen in the nav
      if (preferred < 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) best = links.length - 1;
      activate(best);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(pick); };
    const onResize = () => { place(current); onScroll(); };
    const onClick = e => {
      const a = e.currentTarget;
      const el = document.getElementById(a.dataset.nav);
      preferred = links.indexOf(a);
      lockUntil = performance.now() + 1100;
      activate(preferred);
      setTimeout(onScroll, 1150);
      if (isNarrow()) setMenu(false);
      if (!el) return;
      const card = el.classList.contains('card') ? el : el.querySelector('.card') || el;
      card.classList.remove('is-flash');
      void card.offsetWidth;          // restart the flash if it is clicked twice
      card.classList.add('is-flash');
      setTimeout(() => card.classList.remove('is-flash'), 1400);
    };
    const onMenu = () => setMenu(!document.body.classList.contains('nav-open'));
    const onOwnScroll = () => { preferred = -1; };      // the reader scrolled by hand: the scroll decides again
    const onKey = e => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false); };
    links.forEach(a => a.addEventListener('click', onClick));
    menu?.addEventListener('click', onMenu);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onOwnScroll, { passive: true });
    window.addEventListener('touchmove', onOwnScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    // the first pick waits for the work area to be drawn
    const first = setTimeout(pick, 60);
    return () => {
      clearTimeout(first);
      cancelAnimationFrame(frame);
      links.forEach(a => a.removeEventListener('click', onClick));
      menu?.removeEventListener('click', onMenu);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onOwnScroll);
      window.removeEventListener('touchmove', onOwnScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
}
