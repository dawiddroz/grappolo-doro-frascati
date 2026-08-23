/* ============================================================
   animations.js — GSAP + Lenis (self-hosted in js/vendor/)
   Osteria Il Grappolo d'Oro · Frascati
   - Lenis: UNA istanza + retry-loop, sync ScrollTrigger con flag
   - Reveal head/rating: one-shot once:true
   - Reveal card/stagger: scrub 0.6 + once:true
   - Parallax sottile yPercent ±6 su foto di sezione
   - MAI GSAP sopra la fold (hero = CSS @keyframes puri)
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Lenis: una istanza + retry-loop ---------- */
  function initLenis() {
    if (typeof Lenis === 'undefined') {
      setTimeout(initLenis, 200);
      return;
    }
    if (window.__lenisInstance) {
      return;
    }
    window.__lenisInstance = new Lenis({
      duration: 1.15,
      smoothWheel: true
    });

    function raf(time) {
      window.__lenisInstance.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (!window.__lenisSynced) {
      window.__lenisSynced = true;
      window.__lenisInstance.on('scroll', function () {
        if (window.ScrollTrigger) {
          window.ScrollTrigger.update();
        }
      });
    }
  }
  initLenis();

  /* ---------- GSAP: retry-loop ---------- */
  function initGsap() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      setTimeout(initGsap, 200);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    /* Pre-hide di TUTTI i target subito dopo registerPlugin (anti-blink) */
    gsap.set('[data-reveal]', { autoAlpha: 0, y: 30 });

    /* Sync Lenis una volta sola (flag presente in entrambi i loop) */
    if (window.__lenisInstance && !window.__lenisSynced) {
      window.__lenisSynced = true;
      window.__lenisInstance.on('scroll', ScrollTrigger.update);
    }

    /* Head / rating: one-shot con once:true, zero onLeaveBack */
    document.querySelectorAll('[data-reveal="head"]').forEach(function (el) {
      gsap.to(el, {
        autoAlpha: 1,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        }
      });
    });

    /* Card / stagger: scrub morbido + once:true (mai one-shot secco).
       Offset per indice: le card successive entrano leggermente dopo. */
    document.querySelectorAll('[data-reveal="card"]').forEach(function (el) {
      var idx = 0;
      if (el.parentElement) {
        idx = Array.prototype.indexOf.call(el.parentElement.children, el);
      }
      var off = Math.min(idx * 1.8, 12); // % di viewport, mai oltre 12
      gsap.to(el, {
        autoAlpha: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top ' + (88 - off) + '%',
          end: 'top ' + (30 - off) + '%',
          scrub: 0.6,
          once: true
        }
      });
    });

    /* Parallax sottile ±6% sulle foto di sezione */
    document.querySelectorAll('[data-parallax]').forEach(function (img) {
      var wrap = img.parentElement;
      if (!wrap) {
        return;
      }
      gsap.fromTo(img,
        { yPercent: -6, scale: 1.12 },
        {
          yPercent: 6,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: {
            trigger: wrap,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        }
      );
    });

    window.__gsapReady = true;

    window.addEventListener('load', function () {
      ScrollTrigger.refresh();
    });
  }
  initGsap();
})();
