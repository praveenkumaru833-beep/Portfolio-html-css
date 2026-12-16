/**
 * J.A.R.V.I.S. DEVELOPER HUD SCRIPT
 * Pure Vanilla JavaScript — Iron Man Mask Opening, Dotted Water Wave, Particle Field,
 * Parallax, Typing Engine, Form Validation, Live GitHub Scanner & Optional SFX.
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');

  /* --------------------------------------------------------------------------
     1. Optional Web Audio HUD Sound Effects (Disabled by Default)
     -------------------------------------------------------------------------- */
  const soundToggleBtn = document.getElementById('sound-toggle');
  const soundLabel = soundToggleBtn ? soundToggleBtn.querySelector('.sound-label') : null;
  let soundEnabled = false;
  let audioCtx = null;

  function playHudTone(freq, duration, type) {
    if (!soundEnabled) return;
    try {
      const AudioContextRef = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextRef) return;
      if (!audioCtx) audioCtx = new AudioContextRef();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (duration || 0.08));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (duration || 0.08));
    } catch (err) {
      // Ignore audio failures when blocked by browser policy
    }
  }

  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundToggleBtn.setAttribute('aria-pressed', String(soundEnabled));
      if (soundLabel) {
        soundLabel.textContent = soundEnabled ? 'SFX: ON' : 'SFX: OFF';
      }
      if (soundEnabled) {
        playHudTone(720, 0.09, 'sine');
        showToast('JARVIS HUD AUDIO: ENABLED');
      } else {
        showToast('JARVIS HUD AUDIO: MUTED');
      }
    });
  }

  document.querySelectorAll('.hud-btn, .nav-link, .skill-module').forEach((el) => {
    el.addEventListener('click', () => playHudTone(580, 0.06, 'triangle'));
  });

  /* --------------------------------------------------------------------------
     2. Iron Man Mask Opening Animation & Internal Page Flag
     -------------------------------------------------------------------------- */
  const maskIntro = document.getElementById('mask-intro');
  const maskStatus = document.getElementById('mask-status');
  const maskSkipBtn = document.getElementById('mask-skip');

  // Mark internal page navigations so returning to Home skips the opening mask
  document.querySelectorAll('a[href$=".html"]').forEach((link) => {
    link.addEventListener('click', () => {
      try {
        sessionStorage.setItem('hudInternalNav', '1');
      } catch (err) {}
    });
  });

  function dismissMaskIntro() {
    if (maskIntro) {
      maskIntro.classList.add('is-done');
    }
  }

  if (maskIntro) {
    let fromInternalNav = false;
    try {
      fromInternalNav = sessionStorage.getItem('hudInternalNav') === '1';
      sessionStorage.removeItem('hudInternalNav');
    } catch (err) {}

    if (prefersReducedMotion || fromInternalNav) {
      dismissMaskIntro();
    } else {
      window.setTimeout(() => {
        if (maskStatus) maskStatus.textContent = 'VISOR LOCKED // INITIALIZING HOME HUD';
      }, 1100);
      window.setTimeout(() => {
        if (maskStatus) maskStatus.textContent = 'SYSTEM ONLINE // WELCOME, PRAVEEN KUMAR';
      }, 1900);
      window.setTimeout(dismissMaskIntro, 2650);
    }

    if (maskSkipBtn) {
      maskSkipBtn.addEventListener('click', dismissMaskIntro);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !maskIntro.classList.contains('is-done')) {
        dismissMaskIntro();
      }
    });
  }

  /* --------------------------------------------------------------------------
     3. Dynamic Background Canvas: Dotted Water Wave + Energy Waves + Particles
     -------------------------------------------------------------------------- */
  const canvas = document.getElementById('stark-bg-canvas');

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples = [];
    const particles = [];

    function initParticles() {
      particles.length = 0;
      const count = Math.min(48, Math.max(20, Math.floor((width * height) / 36000)));
      const palette = ['0, 217, 255', '212, 168, 67', '181, 18, 27'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -0.15 - Math.random() * 0.35,
          size: 1.2 + Math.random() * 2.1,
          alpha: 0.25 + Math.random() * 0.45,
          color: palette[i % palette.length],
        });
      }
    }

    function resizeCanvas() {
      width = Math.max(320, window.innerWidth);
      height = Math.max(320, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    }

    function drawEnergyWaveRibbon(yRatio, amp, speed, freq, rgb, alpha) {
      ctx.beginPath();
      const baseY = height * yRatio;
      for (let x = 0; x <= width; x += 18) {
        const y =
          baseY +
          Math.sin(x * freq + time * speed) * amp +
          Math.cos(x * (freq * 0.55) - time * (speed * 0.7)) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      // Subtle red and blue futuristic energy waves
      drawEnergyWaveRibbon(0.28, 18, 1.1, 0.0045, '181, 18, 27', 0.22);
      drawEnergyWaveRibbon(0.76, 22, -1.25, 0.004, '0, 217, 255', 0.2);

      // Dotted water-wave mesh
      const cols = Math.max(26, Math.floor(width / 28));
      const rows = Math.max(14, Math.floor(height / 28));
      const spacingX = width / (cols - 1);
      const baseTop = height * 0.22;
      const depthSpan = height * 0.76;

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].radius += 5.5;
        ripples[i].strength *= 0.965;
        if (ripples[i].strength < 0.03) ripples.splice(i, 1);
      }

      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1);
        const perspectiveScale = 0.55 + depth * 0.8;
        const rowY = baseTop + Math.pow(depth, 1.08) * depthSpan;
        const rowAmp = 6 + depth * 15;

        for (let c = 0; c < cols; c++) {
          const x = c * spacingX;
          const waveA = Math.sin(c * 0.22 - time * 1.4 + r * 0.3);
          const waveB = Math.cos(c * 0.13 + time * 1.0 - r * 0.44);
          let waveOffset = (waveA * 0.6 + waveB * 0.4) * rowAmp;

          let rippleBoost = 0;
          if (pointer.active) {
            const dist = Math.hypot(x - pointer.x, rowY - pointer.y);
            if (dist < 165) {
              const falloff = 1 - dist / 165;
              rippleBoost += falloff;
              waveOffset += Math.sin(dist * 0.08 - time * 4.2) * 11 * falloff;
            }
          }

          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(x - rp.x, rowY - rp.y);
            const ringDist = Math.abs(dist - rp.radius);
            if (ringDist < 55) {
              const factor = (1 - ringDist / 55) * rp.strength;
              rippleBoost += factor;
              waveOffset += Math.sin((dist - rp.radius) * 0.16) * 13 * factor;
            }
          }

          const y = rowY + waveOffset;
          const crest = (waveA + waveB + 2) / 4;
          const radius = (0.95 + depth * 1.15 + crest * 0.85 + Math.min(1.4, rippleBoost)) * (perspectiveScale * 0.78);
          const edgeFade = Math.sin((c / (cols - 1)) * Math.PI);
          const alpha = Math.min(0.5, (0.05 + depth * 0.2 + crest * 0.14 + Math.min(1, rippleBoost) * 0.2) * (0.4 + edgeFade * 0.6));

          const rgb = (c + r) % 7 === 0 ? '212, 168, 67' : '0, 217, 255';
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      // Floating glowing particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      }
    }

    function animate() {
      time += 0.018;
      drawFrame();
      window.requestAnimationFrame(animate);
    }

    resizeCanvas();
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (prefersReducedMotion) drawFrame();
    });

    window.addEventListener('pointerdown', (e) => {
      ripples.push({ x: e.clientX, y: e.clientY, radius: 4, strength: 1 });
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      pointer.active = false;
    });

    if (prefersReducedMotion) {
      drawFrame();
    } else {
      animate();
    }
  }

  /* --------------------------------------------------------------------------
     4. Mouse-Following Light Effect & Holographic Grid Parallax
     -------------------------------------------------------------------------- */
  if (!prefersReducedMotion) {
    let mouseRaf = false;
    let lastX = -500;
    let lastY = -500;

    window.addEventListener('pointermove', (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!mouseRaf) {
        window.requestAnimationFrame(() => {
          const rootStyle = document.documentElement.style;
          rootStyle.setProperty('--mx', `${lastX}px`);
          rootStyle.setProperty('--my', `${lastY}px`);
          const offsetX = ((lastX / window.innerWidth) - 0.5) * -22;
          const offsetY = ((lastY / window.innerHeight) - 0.5) * -22;
          rootStyle.setProperty('--px', `${offsetX.toFixed(1)}px`);
          rootStyle.setProperty('--py', `${offsetY.toFixed(1)}px`);
          mouseRaf = false;
        });
        mouseRaf = true;
      }
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     5. JARVIS Typing Animation
     -------------------------------------------------------------------------- */
  const typingEl = document.getElementById('jarvis-typing');
  const phrases = [
    'Full Stack Web Developer',
    'Technology Enthusiast | AI Explorer',
    'Web Development Intern @ Upstar Softtech',
  ];

  if (typingEl && !prefersReducedMotion) {
    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let deleting = false;

    function typeTick() {
      const target = phrases[phraseIdx];
      let delay = 48;

      if (!deleting) {
        charIdx += 1;
        typingEl.textContent = target.slice(0, charIdx);
        if (charIdx >= target.length) {
          deleting = true;
          delay = 2400;
        }
      } else {
        charIdx -= 1;
        typingEl.textContent = target.slice(0, charIdx);
        delay = 24;
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          delay = 350;
        }
      }
      window.setTimeout(typeTick, delay);
    }

    window.setTimeout(() => {
      deleting = true;
      typeTick();
    }, 2400);
  }

  /* --------------------------------------------------------------------------
     6. Navbar, Mobile Menu, Scroll Progress, Scroll Spy & Back-to-Top
     -------------------------------------------------------------------------- */
  const navbar = document.getElementById('navbar');
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTopBtn = document.getElementById('back-to-top');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-link');
  const sections = document.querySelectorAll('main section[id]');

  function setMobileMenu(open) {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!expanded);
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

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (scrollProgress) scrollProgress.style.width = `${pct.toFixed(2)}%`;
    if (navbar) navbar.classList.toggle('scrolled', scrollTop > 20);
    if (backToTopBtn) backToTopBtn.classList.toggle('visible', scrollTop > 380);
  }

  let scrollRaf = false;
  window.addEventListener('scroll', () => {
    if (!scrollRaf) {
      window.requestAnimationFrame(() => {
        updateScrollUI();
        scrollRaf = false;
      });
      scrollRaf = true;
    }
  }, { passive: true });
  updateScrollUI();

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      playHudTone(680, 0.08, 'sine');
    });
  }

  if ('IntersectionObserver' in window && sections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-32% 0px -56% 0px' }
    );
    sections.forEach((sec) => spyObserver.observe(sec));
  }

  /* --------------------------------------------------------------------------
     7. Scroll Reveal & Staggered Skill Module Entrance
     -------------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  const skillModules = document.querySelectorAll('.skill-module');

  skillModules.forEach((mod, idx) => {
    mod.style.transitionDelay = prefersReducedMotion ? '0ms' : `${idx * 55}ms`;
  });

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
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* --------------------------------------------------------------------------
     8. Stark Lab Modal: Live GitHub Profile Finder Scanner
     -------------------------------------------------------------------------- */
  const openFinderBtn = document.getElementById('open-finder-modal');
  const labModal = document.getElementById('lab-modal');
  const labModalClose = document.getElementById('lab-modal-close');
  const labUsernameInput = document.getElementById('lab-username');
  const labSearchBtn = document.getElementById('lab-search-btn');
  const labResult = document.getElementById('lab-result');

  async function scanGitHubProfile(username) {
    if (!labResult) return;
    const clean = username.trim();
    if (!clean) {
      labResult.textContent = 'ENTER A GITHUB USERNAME TO INITIATE SCAN.';
      return;
    }

    labResult.textContent = 'SCANNING GITHUB REST API...';
    try {
      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`);
      if (!response.ok) {
        labResult.textContent =
          response.status === 404
            ? `TARGET "${clean}" NOT FOUND ON GITHUB.`
            : `API RETURNED STATUS ${response.status}.`;
        return;
      }

      const data = await response.json();
      labResult.innerHTML = '';

      const card = document.createElement('div');
      card.className = 'lab-profile-card';

      const avatar = document.createElement('img');
      avatar.src = data.avatar_url;
      avatar.alt = `${data.login} avatar`;

      const info = document.createElement('div');
      info.className = 'lab-profile-info';

      const name = document.createElement('strong');
      name.textContent = data.name || data.login;

      const stats = document.createElement('p');
      stats.textContent = `@${data.login} | ${data.public_repos} REPOS | ${data.followers} FOLLOWERS`;

      const bio = document.createElement('span');
      bio.textContent = data.bio || 'No public bio listed.';

      info.appendChild(name);
      info.appendChild(stats);
      info.appendChild(bio);
      card.appendChild(avatar);
      card.appendChild(info);
      labResult.appendChild(card);
      playHudTone(860, 0.09, 'sine');
    } catch (err) {
      labResult.textContent = 'UNABLE TO REACH GITHUB API FROM THIS NETWORK.';
    }
  }

  function openLabModal() {
    if (!labModal) return;
    labModal.hidden = false;
    labModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (labUsernameInput) {
      labUsernameInput.focus();
      scanGitHubProfile(labUsernameInput.value);
    }
  }

  function closeLabModal() {
    if (!labModal || labModal.hidden) return;
    labModal.hidden = true;
    labModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (openFinderBtn) openFinderBtn.focus();
  }

  if (openFinderBtn) openFinderBtn.addEventListener('click', openLabModal);
  if (labModalClose) labModalClose.addEventListener('click', closeLabModal);
  if (labModal) {
    labModal.addEventListener('click', (e) => {
      if (e.target === labModal) closeLabModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && labModal && !labModal.hidden) closeLabModal();
  });

  if (labSearchBtn && labUsernameInput) {
    labSearchBtn.addEventListener('click', () => scanGitHubProfile(labUsernameInput.value));
    labUsernameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        scanGitHubProfile(labUsernameInput.value);
      }
    });
  }

  /* --------------------------------------------------------------------------
     9. Contact Form Validation & Email Copy
     -------------------------------------------------------------------------- */
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const directEmailEl = document.getElementById('direct-email');
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (copyEmailBtn && directEmailEl) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = directEmailEl.textContent.trim();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        }
        showToast('EMAIL COPIED TO CLIPBOARD');
      } catch (err) {
        showToast('EMAIL: praveenkumaru833@gmail.com');
      }
    });
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (input) input.classList.toggle('invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
  }

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameVal = document.getElementById('contact-name').value.trim();
      const emailVal = document.getElementById('contact-email').value.trim();
      const subjectVal = document.getElementById('contact-subject').value.trim();
      const messageVal = document.getElementById('contact-message').value.trim();

      let valid = true;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (nameVal.length < 2) {
        setFieldError('contact-name', 'error-name', 'PLEASE ENTER YOUR NAME.');
        valid = false;
      } else {
        setFieldError('contact-name', 'error-name', '');
      }

      if (!emailRegex.test(emailVal)) {
        setFieldError('contact-email', 'error-email', 'ENTER A VALID EMAIL ADDRESS.');
        valid = false;
      } else {
        setFieldError('contact-email', 'error-email', '');
      }

      if (subjectVal.length < 2) {
        setFieldError('contact-subject', 'error-subject', 'PLEASE ENTER A SUBJECT.');
        valid = false;
      } else {
        setFieldError('contact-subject', 'error-subject', '');
      }

      if (messageVal.length < 5) {
        setFieldError('contact-message', 'error-message', 'MESSAGE MUST BE AT LEAST 5 CHARACTERS.');
        valid = false;
      } else {
        setFieldError('contact-message', 'error-message', '');
      }

      if (!valid) {
        if (formFeedback) formFeedback.hidden = true;
        playHudTone(260, 0.12, 'sawtooth');
        return;
      }

      const mailSubject = encodeURIComponent(`[PORTFOLIO] ${subjectVal} — ${nameVal}`);
      const mailBody = encodeURIComponent(
        `Sender: ${nameVal} (${emailVal})\n\n${messageVal}`
      );

      if (formFeedback) {
        formFeedback.hidden = false;
        formFeedback.textContent =
          'TRANSMISSION VALIDATED // OPENING YOUR EMAIL CLIENT TO SEND TO praveenkumaru833@gmail.com.';
      }
      playHudTone(880, 0.11, 'sine');
      showToast('UPLINK READY // LAUNCHING EMAIL CLIENT');
      window.location.href = `mailto:praveenkumaru833@gmail.com?subject=${mailSubject}&body=${mailBody}`;
    });
  }

  /* --------------------------------------------------------------------------
     10. HUD Toast Notification
     -------------------------------------------------------------------------- */
  const toastEl = document.getElementById('hud-toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    window.requestAnimationFrame(() => toastEl.classList.add('show'));
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('show');
      window.setTimeout(() => {
        if (!toastEl.classList.contains('show')) toastEl.hidden = true;
      }, 240);
    }, 2600);
  }
})();
