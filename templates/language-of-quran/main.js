/* Language of Quran — progressive enhancements (no dependencies).
   Everything here is optional: pages stay readable and navigable without JS. */
(function () {
  'use strict';

  var root = document.documentElement;
  // Enables the JS-only mobile nav collapse; without JS the nav stays expanded.
  root.classList.add('js');
  var STORAGE_KEY = 'loq-theme';
  var motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function safeGetTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function safeSetTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      /* storage unavailable (private mode, file://, etc.) */
    }
  }

  /* ---------------------------------------------------------------------
     Theme toggle
     --------------------------------------------------------------------- */
  var themeButtons = document.querySelectorAll('[data-theme-toggle]');

  function currentTheme() {
    if (root.dataset.theme === 'dark' || root.dataset.theme === 'light') {
      return root.dataset.theme;
    }
    return motionQuery && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function syncThemeButtons(theme) {
    for (var i = 0; i < themeButtons.length; i++) {
      var button = themeButtons[i];
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.setAttribute(
        'aria-label',
        theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
  }

  function applyTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') return;
    if (theme === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    syncThemeButtons(theme);
  }

  applyTheme(currentTheme());

  for (var t = 0; t < themeButtons.length; t++) {
    themeButtons[t].addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      safeSetTheme(next);
    });
  }

  /* Follow the OS preference until the visitor makes an explicit choice. */
  if (window.matchMedia) {
    var systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (event) {
      if (safeGetTheme() === null) applyTheme(event.matches ? 'dark' : 'light');
    };
    if (typeof systemQuery.addEventListener === 'function') {
      systemQuery.addEventListener('change', onSystemChange);
    } else if (typeof systemQuery.addListener === 'function') {
      systemQuery.addListener(onSystemChange);
    }
  }

  /* ---------------------------------------------------------------------
     Mobile navigation (landing page)
     --------------------------------------------------------------------- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    var setNavOpen = function (open) {
      navToggle.setAttribute('aria-expanded', String(open));
      primaryNav.classList.toggle('is-open', open);
    };

    navToggle.addEventListener('click', function () {
      setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    var navLinks = primaryNav.querySelectorAll('a');
    for (var n = 0; n < navLinks.length; n++) {
      navLinks[n].addEventListener('click', function () {
        setNavOpen(false);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (
        navToggle.getAttribute('aria-expanded') === 'true' &&
        !primaryNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setNavOpen(false);
      }
    });

    if (window.matchMedia) {
      var desktopQuery = window.matchMedia('(min-width: 960px)');
      var onDesktopChange = function (event) {
        if (event.matches) setNavOpen(false);
      };
      if (typeof desktopQuery.addEventListener === 'function') {
        desktopQuery.addEventListener('change', onDesktopChange);
      } else if (typeof desktopQuery.addListener === 'function') {
        desktopQuery.addListener(onDesktopChange);
      }
    }
  }

  /* ---------------------------------------------------------------------
     Scroll reveal — subtle fade/rise, skipped for reduced motion.
     Content is visible by default; only armed once JS confirms support.
     --------------------------------------------------------------------- */
  var revealItems = document.querySelectorAll('[data-reveal]');
  var allowMotion = !(motionQuery && motionQuery.matches);

  if (allowMotion && 'IntersectionObserver' in window && revealItems.length > 0) {
    root.classList.add('motion-ready');

    var observer = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('is-visible');
            observer.unobserve(entries[i].target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    // Anything already on screen at load appears immediately without animation.
    for (var r = 0; r < revealItems.length; r++) {
      observer.observe(revealItems[r]);
    }
  }

  /* Handle the user toggling reduced motion mid-session. */
  if (motionQuery) {
    var onMotionChange = function (event) {
      if (event.matches) {
        root.classList.remove('motion-ready');
        for (var i = 0; i < revealItems.length; i++) {
          revealItems[i].classList.add('is-visible');
        }
      }
    };
    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', onMotionChange);
    } else if (typeof motionQuery.addListener === 'function') {
      motionQuery.addListener(onMotionChange);
    }
  }

  /* ---------------------------------------------------------------------
     Footer year
     --------------------------------------------------------------------- */
  var yearNodes = document.querySelectorAll('[data-year]');
  var year = String(new Date().getFullYear());
  for (var y = 0; y < yearNodes.length; y++) {
    yearNodes[y].textContent = year;
  }
})();
