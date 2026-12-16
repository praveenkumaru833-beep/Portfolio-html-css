/**
 * Praveen Kumar U — Multi-Page Portfolio Interactivity & Dotted Water Wave Canvas
 * Pure vanilla JavaScript with progressive enhancement & reduced-motion support.
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');

  /* --------------------------------------------------------------------------
     1. Dotted Water Wave Canvas Animation
     -------------------------------------------------------------------------- */
  const waveCanvas = document.getElementById('wave-canvas');

  if (waveCanvas && waveCanvas.getContext) {
    const ctx = waveCanvas.getContext('2d');
    const hostEl = waveCanvas.parentElement;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    let rafId = null;
    let primaryRgb = '15, 118, 110';
    let secondaryRgb = '56, 189, 248';
    const pointer = { x: -9999, y: -9999, active: false };

    function syncWaveColors() {
      const styles = getComputedStyle(document.documentElement);
      const p = styles.getPropertyValue('--wave-rgb').trim();
      const s = styles.getPropertyValue('--wave-secondary-rgb').trim();
      if (p) primaryRgb = p;
      if (s) secondaryRgb = s;
    }

    function resizeCanvas() {
      if (!hostEl) return;
      const rect = hostEl.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(180, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      waveCanvas.width = width * dpr;
      waveCanvas.height = height * dpr;
      waveCanvas.style.width = `${width}px`;
      waveCanvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawWaveFrame() {
      ctx.clearRect(0, 0, width, height);

      const cols = Math.max(26, Math.floor(width / 24));
      const rows = Math.max(10, Math.floor(height / 20));
      const spacingX = width / (cols - 1);
      const baseTop = height * 0.34;
      const depthSpan = height * 0.64;

      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1); // 0 = back horizon, 1 = foreground
        const perspectiveScale = 0.55 + depth * 0.75;
        const rowY = baseTop + Math.pow(depth, 1.15) * depthSpan;
        const rowAmp = (7 + depth * 15);

        for (let c = 0; c < cols; c++) {
          const x = c * spacingX;

          // Overlapping traveling water waves
          const waveA = Math.sin(c * 0.24 - time * 1.45 + r * 0.32);
          const waveB = Math.cos(c * 0.14 + time * 1.05 - r * 0.48);
          const waveC = Math.sin((c + r) * 0.18 - time * 0.85);
          let waveOffset = (waveA * 0.5 + waveB * 0.32 + waveC * 0.18) * rowAmp;

          // Subtle interactive ripple around cursor
          let rippleBoost = 0;
          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = rowY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 160) {
              const falloff = 1 - dist / 160;
              rippleBoost = falloff;
              waveOffset += Math.sin(dist * 0.08 - time * 4.5) * 10 * falloff;
            }
          }

          const y = rowY + waveOffset;
          const crest = (waveA + waveB + 2) / 4; // 0..1 crest height
          const radius = (1.1 + depth * 1.35 + crest * 0.9 + rippleBoost * 1.2) * (perspectiveScale * 0.82);

          // Edge & top-left fade so hero text stays crisp
          const edgeFadeX = Math.sin((c / (cols - 1)) * Math.PI);
          const alpha = Math.min(0.62, (0.1 + depth * 0.26 + crest * 0.2 + rippleBoost * 0.22) * (0.45 + edgeFadeX * 0.55));

          const useSecondary = (c + r) % 5 === 0 || rippleBoost > 0.35;
          const rgb = useSecondary ? secondaryRgb : primaryRgb;

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }
    }

    function animateWave() {
      time += 0.018;
      drawWaveFrame();
      rafId = window.requestAnimationFrame(animateWave);
    }

    if (hostEl) {
      hostEl.addEventListener('pointermove', (e) => {
        const rect = hostEl.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      });

      hostEl.addEventListener('pointerleave', () => {
        pointer.active = false;
      });
    }

    window.addEventListener('resize', () => {
      resizeCanvas();
      if (prefersReducedMotion) drawWaveFrame();
    });

    syncWaveColors();
    resizeCanvas();

    if (prefersReducedMotion) {
      drawWaveFrame();
    } else {
      animateWave();
    }

    // Re-sync wave colors whenever data-theme changes
    const themeObserver = new MutationObserver(() => {
      syncWaveColors();
      if (prefersReducedMotion) drawWaveFrame();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* --------------------------------------------------------------------------
     2. Theme Management (Light / Dark)
     -------------------------------------------------------------------------- */
  const themeToggle = document.getElementById('theme-toggle');

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }
    if (persist) {
      try {
        localStorage.setItem('theme', theme);
      } catch (err) {
        // Ignore storage errors in restricted contexts
      }
    }
  }

  const initialTheme = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(initialTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      showToast(`Switched to ${next} theme`);
    });
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    try {
      if (!localStorage.getItem('theme')) {
        applyTheme(e.matches ? 'dark' : 'light', false);
      }
    } catch (err) {
      applyTheme(e.matches ? 'dark' : 'light', false);
    }
  });

  /* --------------------------------------------------------------------------
     3. Mobile Navigation Drawer
     -------------------------------------------------------------------------- */
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  function setMobileMenu(open) {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!isExpanded);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setMobileMenu(false);
        navToggle.focus();
      }
    });
  }

  /* --------------------------------------------------------------------------
     4. Scroll Progress, Navbar Shadow & Back-to-Top
     -------------------------------------------------------------------------- */
  const scrollProgress = document.getElementById('scroll-progress');
  const navbar = document.getElementById('navbar');
  const backToTopBtn = document.getElementById('back-to-top');

  function handleScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${progress.toFixed(2)}%`;
    }
    if (navbar) {
      navbar.classList.toggle('scrolled', scrollTop > 12);
    }
    if (backToTopBtn) {
      backToTopBtn.classList.toggle('visible', scrollTop > 280);
    }
  }

  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          handleScrollUI();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    },
    { passive: true }
  );
  handleScrollUI();

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. Scroll Reveal Animations
     -------------------------------------------------------------------------- */
  const revealElements = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  /* --------------------------------------------------------------------------
     6. Hero Typed Role Rotator (Home Page)
     -------------------------------------------------------------------------- */
  const typedRoleEl = document.getElementById('typed-role');
  const roles = [
    'Web Development Intern & Final-year CSE Student',
    'Building Web Apps with HTML, CSS & JavaScript',
    'Interning at Upstars Softech Private Limited, Bengaluru',
  ];

  if (typedRoleEl && !prefersReducedMotion) {
    let roleIdx = 0;
    let charIdx = roles[0].length;
    let isDeleting = false;

    const tick = () => {
      const currentPhrase = roles[roleIdx];
      let delay = 44;

      if (!isDeleting) {
        charIdx += 1;
        typedRoleEl.textContent = currentPhrase.slice(0, charIdx);
        if (charIdx >= currentPhrase.length) {
          isDeleting = true;
          delay = 2500;
        }
      } else {
        charIdx -= 1;
        typedRoleEl.textContent = currentPhrase.slice(0, charIdx);
        delay = 24;
        if (charIdx <= 0) {
          isDeleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          delay = 360;
        }
      }

      window.setTimeout(tick, delay);
    };

    window.setTimeout(() => {
      isDeleting = true;
      tick();
    }, 2600);
  }

  /* --------------------------------------------------------------------------
     7. Interactive Skills Filter (Skills Page)
     -------------------------------------------------------------------------- */
  const filterButtons = document.querySelectorAll('.filter-btn');
  const skillGroups = document.querySelectorAll('.skills-group');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });

      skillGroups.forEach((group) => {
        const match = filter === 'all' || group.dataset.category === filter;
        group.classList.toggle('is-hidden', !match);
      });
    });
  });

  /* --------------------------------------------------------------------------
     8. Project Case Study Modal (Home & Projects Pages)
     -------------------------------------------------------------------------- */
  const projectData = {
    'github-finder': {
      kicker: 'JavaScript Project · REST API',
      title: 'GitHub Profile Finder',
      summary:
        'A responsive search tool built with HTML, CSS, and vanilla JavaScript that queries the GitHub REST API to look up developer profiles in real time.',
      highlights: [
        'Searches any GitHub username dynamically using the Fetch API and async/await.',
        'Displays avatar, bio, location, followers/following counts, and public repository metrics.',
        'Includes clean empty-state handling and user-not-found error states.',
        'Styled with responsive CSS layouts for desktop and mobile screens.',
      ],
      tags: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'GitHub REST API'],
      liveUrl: 'https://github.com/praveenkumaru833-beep',
      linkLabel: 'View on GitHub ↗',
    },
    portfolio: {
      kicker: 'Featured Project · Multi-Page Site',
      title: 'Personal Portfolio Website',
      summary:
        'A multi-page responsive developer portfolio engineered from scratch with semantic HTML, a custom light/dark CSS variable system, and modular vanilla JavaScript.',
      highlights: [
        'Interactive HTML5 Canvas dotted water wave animation with cursor ripple feedback.',
        'Dedicated individual pages for Home, About, Skills, Experience, Projects, and Contact.',
        'Light/dark theme switcher with localStorage persistence and reduced-motion support.',
        'Interactive skill filters, project case-study modal, email clipboard copy, and contact composer.',
      ],
      tags: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'Canvas API', 'Responsive UI'],
      liveUrl: 'https://praveen-portfolio-2026.netlify.app/',
      linkLabel: 'Open Live Site ↗',
    },
  };

  const modal = document.getElementById('project-modal');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalHighlights = document.getElementById('modal-highlights');
  const modalTags = document.getElementById('modal-tags');
  const modalLiveLink = document.getElementById('modal-live-link');
  const modalCloseX = document.getElementById('modal-close');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  let lastFocusedTrigger = null;

  function openProjectModal(projectId, triggerEl) {
    const data = projectData[projectId];
    if (!modal || !data) return;

    lastFocusedTrigger = triggerEl || document.activeElement;
    modalKicker.textContent = data.kicker;
    modalTitle.textContent = data.title;
    modalSummary.textContent = data.summary;

    modalHighlights.innerHTML = '';
    data.highlights.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      modalHighlights.appendChild(li);
    });

    modalTags.innerHTML = '';
    data.tags.forEach((tagName) => {
      const span = document.createElement('span');
      span.className = 'tag tag-solid';
      span.textContent = tagName;
      modalTags.appendChild(span);
    });

    if (modalLiveLink) {
      modalLiveLink.href = data.liveUrl;
      modalLiveLink.textContent = data.linkLabel || 'Open Link ↗';
    }

    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalCloseX) modalCloseX.focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  document.querySelectorAll('.project-detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProjectModal(btn.dataset.projectId, btn);
    });
  });

  if (modalCloseX) modalCloseX.addEventListener('click', closeProjectModal);
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProjectModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeProjectModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      closeProjectModal();
    }
  });

  /* --------------------------------------------------------------------------
     9. Copy Email & Contact Form Handler (Contact Page)
     -------------------------------------------------------------------------- */
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const emailTextEl = document.getElementById('email-text');
  const contactForm = document.getElementById('contact-form');

  if (copyEmailBtn && emailTextEl) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = emailTextEl.textContent.trim();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const temp = document.createElement('textarea');
          temp.value = email;
          temp.setAttribute('readonly', '');
          temp.style.position = 'absolute';
          temp.style.left = '-9999px';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        showToast('Email copied to clipboard');
      } catch (err) {
        showToast('Copy failed — use praveenkumaru833@gmail.com');
      }
    });
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('sender-name');
      const subjectInput = document.getElementById('sender-subject');
      const messageInput = document.getElementById('sender-message');

      const name = nameInput.value.trim();
      const subject = subjectInput.value.trim();
      const message = messageInput.value.trim();

      if (!name || !subject || !message) {
        showToast('Please fill in your name, subject, and message');
        if (!name) nameInput.focus();
        else if (!subject) subjectInput.focus();
        else messageInput.focus();
        return;
      }

      const mailtoSubject = encodeURIComponent(`[Portfolio] ${subject} — ${name}`);
      const mailtoBody = encodeURIComponent(`Hi Praveen,\n\n${message}\n\nBest regards,\n${name}`);
      window.location.href = `mailto:praveenkumaru833@gmail.com?subject=${mailtoSubject}&body=${mailtoBody}`;
      showToast('Opening your email client...');
    });
  }

  /* --------------------------------------------------------------------------
     10. Toast Notification & Dynamic Year
     -------------------------------------------------------------------------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;

    window.requestAnimationFrame(() => {
      toastEl.classList.add('show');
    });

    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('show');
      window.setTimeout(() => {
        if (!toastEl.classList.contains('show')) {
          toastEl.hidden = true;
        }
      }, 240);
    }, 2600);
  }

  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
