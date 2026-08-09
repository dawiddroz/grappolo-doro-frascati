/* ============================================================
   main.js — Osteria Il Grappolo d'Oro (Frascati)
   Componenti non-GSAP: pill status live, riga oggi, burger,
   counter, carousel recensioni, cookie banner + mappa differita,
   sticky CTA, lightbox, ancoraggi smooth, safety net 4s.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. Pill status aperto/chiuso (orari reali dal brief) ---------- */
  /* Indice 0 = Domenica (getDay()); orari indicativi 11:30-15:00 / 19:00-22:30 */
  var SCHEDULE = [
    [[11.5, 15], [19, 22.5]], /* 0 Domenica */
    [[11.5, 15], [19, 22.5]], /* 1 Lunedì  */
    [[11.5, 15], [19, 22.5]], /* 2 Martedì */
    [[11.5, 15], [19, 22.5]], /* 3 Mercoledì */
    [[11.5, 15], [19, 22.5]], /* 4 Giovedì */
    [[11.5, 15], [19, 22.5]], /* 5 Venerdì */
    [[11.5, 15], [19, 22.5]]  /* 6 Sabato  */
  ];

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function fmtHour(h) {
    var m = Math.round((h - Math.floor(h)) * 60);
    if (m === 60) {
      h += 1;
      m = 0;
    }
    return pad2(Math.floor(h)) + ':' + pad2(m);
  }

  function updateStatus() {
    var now = new Date();
    var slots = SCHEDULE[now.getDay()];
    var mins = now.getHours() * 60 + now.getMinutes();
    var text = '';
    var open = false;
    var i;

    for (i = 0; i < slots.length; i++) {
      if (mins >= slots[i][0] * 60 && mins < slots[i][1] * 60) {
        open = true;
        text = 'Aperto ora · chiudiamo alle ' + fmtHour(slots[i][1]);
        break;
      }
    }

    if (!open) {
      var next = null;
      for (i = 0; i < slots.length; i++) {
        if (mins < slots[i][0] * 60) {
          next = slots[i][0];
          break;
        }
      }
      if (next !== null) {
        text = 'Apriamo oggi alle ' + fmtHour(next);
      } else {
        text = 'Chiuso · riapriamo domani alle ' + fmtHour(SCHEDULE[(now.getDay() + 1) % 7][0][0]);
      }
    }

    var pills = document.querySelectorAll('.status-pill');
    for (i = 0; i < pills.length; i++) {
      var txt = pills[i].querySelector('.status-text');
      if (txt) {
        txt.textContent = text;
      }
      pills[i].classList.toggle('is-open', open);
    }
  }

  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- 2. Riga di oggi nella tabella orari ---------- */
  var todayIndex = new Date().getDay();
  var todayRow = document.querySelector('tr[data-day="' + (todayIndex === 0 ? 7 : todayIndex) + '"]');
  if (todayRow) {
    todayRow.classList.add('is-today');
  }

  /* ---------- 3. Menu mobile ---------- */
  var burger = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');

  if (burger && mobileMenu) {
    burger.addEventListener('click', function () {
      var isOpen = mobileMenu.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      burger.setAttribute('aria-label', isOpen ? 'Chiudi il menu' : 'Apri il menu');
    });

    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileMenu.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Apri il menu');
      });
    });
  }

  /* ---------- 4. Counter animati (IntersectionObserver + rAF) ---------- */
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    var duration = 1500;
    var start = null;

    function easeOutCubic(p) {
      return 1 - Math.pow(1 - p, 3);
    }

    function frame(ts) {
      if (start === null) {
        start = ts;
      }
      var progress = Math.min((ts - start) / duration, 1);
      var value = target * easeOutCubic(progress);
      var display;
      if (decimals > 0) {
        display = value.toFixed(decimals).replace('.', ',');
      } else {
        display = Math.round(value).toString();
      }
      el.textContent = display + suffix;
      if (progress < 1) {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }

  function setCounterFinal(el) {
    var t = parseFloat(el.getAttribute('data-count')) || 0;
    var d = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var s = el.getAttribute('data-suffix') || '';
    el.textContent = (d > 0 ? (t / Math.pow(10, d)).toFixed(d).replace('.', ',') : t) + s;
  }

  var counters = document.querySelectorAll('.counter');
  if ('IntersectionObserver' in window && counters.length) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    counters.forEach(function (el) {
      counterObserver.observe(el);
    });
  } else {
    counters.forEach(setCounterFinal);
  }

  /* ---------- 5. Carousel recensioni (autoplay, dots, swipe) ---------- */
  var track = document.getElementById('reviewsTrack');
  var dotsWrap = document.getElementById('reviewsDots');

  if (track && dotsWrap) {
    var slides = track.children;
    var current = 0;
    var autoplayTimer = null;
    var touchStartX = null;
    var AUTOPLAY_MS = 5000;

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + current * 100 + '%)';
      var dots = dotsWrap.querySelectorAll('button');
      for (var i = 0; i < dots.length; i++) {
        dots[i].setAttribute('aria-selected', i === current ? 'true' : 'false');
      }
    }

    function startAutoplay() {
      stopAutoplay();
      autoplayTimer = setInterval(function () {
        goTo(current + 1);
      }, AUTOPLAY_MS);
    }

    function stopAutoplay() {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    }

    for (var s = 0; s < slides.length; s++) {
      (function (idx) {
        var dot = document.createElement('button');
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        dot.setAttribute('aria-label', 'Recensione ' + (idx + 1) + ' di ' + slides.length);
        dot.addEventListener('click', function () {
          goTo(idx);
          startAutoplay();
        });
        dotsWrap.appendChild(dot);
      })(s);
    }

    track.addEventListener('mouseenter', stopAutoplay);
    track.addEventListener('mouseleave', startAutoplay);
    track.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].clientX;
      stopAutoplay();
    }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (touchStartX === null) {
        return;
      }
      var delta = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(delta) >= 40) {
        goTo(current + (delta < 0 ? 1 : -1));
      }
      touchStartX = null;
      startAutoplay();
    }, { passive: true });

    startAutoplay();
  }

  /* ---------- 7. Sticky CTA mobile (slide-in, nascondi sul footer) ---------- */
  var stickyCta = document.getElementById('stickyCta');
  var siteFooter = document.getElementById('siteFooter');

  function onScroll() {
    if (!stickyCta) {
      return;
    }
    stickyCta.classList.toggle('is-visible', window.scrollY > 300);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (stickyCta && siteFooter && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        stickyCta.classList.toggle('is-hidden', entry.isIntersecting);
      });
    }).observe(siteFooter);
  }

  /* ---------- 8. Lightbox gallery (vanilla) ---------- */
  var lightbox = document.getElementById('lightbox');

  if (lightbox) {
    var lbImg = lightbox.querySelector('img');
    var lbCount = document.getElementById('lightboxCount');
    var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-scroll figure'));
    var lbIndex = 0;

    function openLb(index) {
      if (!items.length) {
        return;
      }
      lbIndex = (index + items.length) % items.length;
      var img = items[lbIndex].querySelector('img');
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCount.textContent = (lbIndex + 1) + ' / ' + items.length;
      lightbox.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeLb() {
      lightbox.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    items.forEach(function (figure, index) {
      figure.addEventListener('click', function () {
        openLb(index);
      });
    });

    document.getElementById('lightboxClose').addEventListener('click', closeLb);
    document.getElementById('lightboxPrev').addEventListener('click', function () {
      openLb(lbIndex - 1);
    });
    document.getElementById('lightboxNext').addEventListener('click', function () {
      openLb(lbIndex + 1);
    });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) {
        closeLb();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) {
        return;
      }
      if (e.key === 'Escape') {
        closeLb();
      }
      if (e.key === 'ArrowLeft') {
        openLb(lbIndex - 1);
      }
      if (e.key === 'ArrowRight') {
        openLb(lbIndex + 1);
      }
    });
  }

  /* ---------- 9. Ancoraggi smooth (Lenis-aware) ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var href = link.getAttribute('href');
      if (!href || href.length < 2) {
        return;
      }
      var target = document.querySelector(href);
      if (!target) {
        return;
      }
      e.preventDefault();
      if (window.__lenisInstance) {
        window.__lenisInstance.scrollTo(target, { offset: -70, duration: 1.2 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  /* ---------- 10. Safety net 4s gated (solo se GSAP non è pronto) ---------- */
  setTimeout(function () {
    if (!window.__gsapReady) {
      document.body.classList.add('no-gsap');
    }
  }, 4000);
})();
