/* HUMAN TOUCH – progressive enhancements. The page is fully usable without this file. */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* 1. Scroll reveal: what is already on screen shows instantly, the rest steps in as it arrives. */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  revealEls.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('is-in');
  });
  root.classList.add('js-ready');
  if (hasIO && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    revealEls.forEach((el) => { if (!el.classList.contains('is-in')) io.observe(el); });
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* 2. Navbar: shown once the hero's Apply button has scrolled out of view. */
  const bar = document.querySelector('[data-bar]');
  const heroCta = document.querySelector('[data-hero-cta]');
  if (bar && heroCta && hasIO) {
    new IntersectionObserver(([e]) => bar.classList.toggle('is-on', !e.isIntersecting), { rootMargin: '-8px 0px 0px 0px' }).observe(heroCta);
  }

  /* 3. Section rail: highlights the section crossing the middle of the screen; hidden over the hero. */
  const rail = document.querySelector('[data-rail]');
  const sections = Array.from(document.querySelectorAll('[data-spy]'));
  const links = new Map(Array.from(document.querySelectorAll('[data-spy-link]')).map((a) => [a.dataset.spyLink, a]));
  const setActive = (id) => {
    links.forEach((a, key) => { if (key === id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    if (rail) rail.classList.toggle('is-on', Boolean(id));
  };
  if (rail && sections.length && hasIO) {
    const inView = new Set();
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
      const active = sections.find((s) => inView.has(s.id));
      setActive(active ? active.id : null);
    }, { rootMargin: '-50% 0px -50% 0px' });   // a line across the middle of the viewport
    sections.forEach((s) => spy.observe(s));
    // clicking a rail item marks it immediately (the smooth scroll then confirms it)
    links.forEach((a, id) => a.addEventListener('click', () => setActive(id)));
  }

  /* 4. Apply-section layout variant for review: ?apply=bg (default) or ?apply=split */
  const variant = new URLSearchParams(window.location.search).get('apply');
  const applySection = document.getElementById('apply');
  if (applySection && (variant === 'bg' || variant === 'split')) {
    applySection.classList.remove('apply--bg', 'apply--split');
    applySection.classList.add('apply--' + variant);
  }

  /* 5. Deadline countdown ("19 days left"). Deadline = end of Sun Dec 27 2026, Boston time (UTC-5). */
  const DEADLINE = Date.parse('2026-12-28T05:00:00Z');
  const daysLeft = Math.ceil((DEADLINE - Date.now()) / 86400000);
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    if (daysLeft < 1 || daysLeft > 45) return;
    el.textContent = daysLeft === 1 ? 'last day' : `${daysLeft} days left`;
    el.hidden = false;
  });
})();
