/**
 * Praveen Kumar U — Multi-Page Portfolio Interactivity & Dotted Water Wave Canvas
 * Pure vanilla JavaScript with progressive enhancement & reduced-motion support.
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');

  /* --------------------------------------------------------------------------
     0. Load Dynamic Portfolio Content from PortfolioStore (Admin CMS)
     -------------------------------------------------------------------------- */
  const store = window.PortfolioStore || null;
  let cmsData = store ? store.load() : null;
  let activeEmail = (cmsData && cmsData.contact && cmsData.contact.email) || 'praveenkumaru833@gmail.com';
  let activeOwnerName = (cmsData && cmsData.profile && cmsData.profile.name) || 'Praveen Kumar U';
  let activeRoles =
    cmsData && cmsData.profile && Array.isArray(cmsData.profile.roles) && cmsData.profile.roles.length
      ? cmsData.profile.roles.slice()
      : [
          'Web Development Intern & Final-year CSE Student',
          'Building Web Apps with HTML, CSS & JavaScript',
          'Interning at Upstars Softech Private Limited, Bengaluru',
        ];
  const projectDataMap = {};

  function safeUrl(url, allowDataImage) {
    if (store && typeof store.sanitizeUrl === 'function') {
      return store.sanitizeUrl(url, allowDataImage);
    }
    return typeof url === 'string' ? url.trim() : '';
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function buildTagSpan(tagItem) {
    const name = typeof tagItem === 'string' ? tagItem : tagItem.name;
    const style = typeof tagItem === 'string' ? 'solid' : tagItem.style;
    const iconUrl = typeof tagItem === 'object' && tagItem ? safeUrl(tagItem.iconUrl || '', true) : '';
    const span = createEl('span', `tag ${style === 'outline' ? 'tag-outline' : 'tag-solid'}`);
    if (iconUrl) {
      const icon = document.createElement('img');
      icon.src = iconUrl;
      icon.alt = '';
      icon.className = 'tag-icon';
      span.appendChild(icon);
    }
    span.appendChild(document.createTextNode(name));
    return span;
  }

  function buildFinderMock() {
    const preview = createEl('div', 'finder-preview');
    preview.setAttribute('aria-label', 'GitHub Profile Finder UI preview');
    const bar = createEl('div', 'finder-bar');
    bar.appendChild(createEl('span', 'finder-bar-dot'));
    const ghHandle =
      cmsData && cmsData.profile && cmsData.profile.githubUrl
        ? cmsData.profile.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/+$/, '')
        : 'praveenkumaru833-beep';
    bar.appendChild(createEl('span', '', `github.com/users/${ghHandle || 'developer'}`));
    const mock = createEl('div', 'finder-profile-mock');
    mock.appendChild(createEl('div', 'finder-avatar-mock', 'GH'));
    const lines = createEl('div', 'finder-lines');
    lines.appendChild(createEl('div', 'finder-name-mock', 'GitHub Profile Finder'));
    lines.appendChild(createEl('div', 'finder-stats-mock', 'Repos • Followers • Bio • Live API'));
    mock.appendChild(lines);
    preview.appendChild(bar);
    preview.appendChild(mock);
    return preview;
  }

  function buildProjectCard(proj, isHome) {
    if (proj.isPlaceholder) {
      const card = createEl('article', 'project-card placeholder');
      const top = createEl('div', 'placeholder-top');
      top.appendChild(createEl('span', 'roadmap-badge', proj.badge || 'Next Milestone'));
      top.appendChild(createEl('span', 'roadmap-pct', proj.kicker || 'Upcoming'));
      card.appendChild(top);
      card.appendChild(createEl('h3', '', proj.title));
      card.appendChild(createEl('p', '', proj.shortDescription));
      const bar = createEl('div', 'roadmap-bar');
      bar.setAttribute('aria-label', 'Milestone progress');
      const fill = createEl('div', 'roadmap-bar-fill');
      fill.style.width = `${Math.max(0, Math.min(100, Number(proj.progressPct) || 0))}%`;
      bar.appendChild(fill);
      card.appendChild(bar);
      const tagRow = createEl('div', 'tag-row small');
      (proj.tags || []).forEach((t) => tagRow.appendChild(buildTagSpan(t)));
      card.appendChild(tagRow);
      return card;
    }

    const card = createEl('article', 'project-card');
    card.dataset.project = proj.id;
    card.appendChild(createEl('span', 'badge', proj.badge || 'Project'));

    const thumb = createEl('div', 'project-thumb');
    const safeImg = safeUrl(proj.imageUrl || '', true);
    if (safeImg) {
      const img = document.createElement('img');
      img.src = safeImg;
      img.alt = `Screenshot of ${proj.title}`;
      const fallback = createEl('div', 'project-thumb-fallback');
      fallback.appendChild(createEl('span', '', 'Preview unavailable'));
      img.addEventListener('error', () => {
        img.style.display = 'none';
        fallback.style.display = 'flex';
      });
      thumb.appendChild(img);
      thumb.appendChild(fallback);
    } else if (proj.previewStyle === 'finder-mock' || proj.enableFinderTool) {
      thumb.appendChild(buildFinderMock());
    } else {
      const fallback = createEl('div', 'project-thumb-fallback');
      fallback.style.display = 'flex';
      fallback.appendChild(createEl('span', '', proj.title));
      thumb.appendChild(fallback);
    }
    card.appendChild(thumb);

    card.appendChild(createEl('h3', '', proj.title));
    card.appendChild(
      createEl('p', '', (isHome && proj.homeDescription) || proj.shortDescription || '')
    );

    const tagRow = createEl('div', 'tag-row small');
    (proj.tags || []).forEach((t) => tagRow.appendChild(buildTagSpan(t)));
    card.appendChild(tagRow);

    const actions = createEl('div', 'project-actions');
    const detailBtn = createEl('button', 'project-link project-detail-btn', 'Case study →');
    detailBtn.type = 'button';
    detailBtn.dataset.projectId = proj.id;
    actions.appendChild(detailBtn);

    const secUrl = safeUrl(proj.secondaryUrl || proj.liveUrl || '', false);
    if (secUrl) {
      const link = createEl('a', 'project-link secondary', proj.secondaryLabel || 'Open ↗');
      link.href = secUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.appendChild(link);
    }
    card.appendChild(actions);
    return card;
  }

  function buildRoadmapCards(items) {
    const frag = document.createDocumentFragment();
    (items || []).forEach((step) => {
      const card = createEl('div', 'roadmap-step');
      const imgUrl = safeUrl(step.imageUrl || '', true);
      if (imgUrl) {
        const img = document.createElement('img');
        img.src = imgUrl;
        img.alt = step.title;
        img.className = 'roadmap-step-img';
        card.appendChild(img);
      }
      card.appendChild(createEl('div', 'roadmap-step-num', step.stage));
      card.appendChild(createEl('h3', '', step.title));
      card.appendChild(createEl('p', '', step.description));
      frag.appendChild(card);
    });
    return frag;
  }

  function buildEntryCard(item, opts) {
    const article = createEl('article', opts.timeline ? 'entry timeline-item' : 'entry');
    if (opts.timeline) {
      article.appendChild(
        createEl('div', `timeline-marker${item.isCurrent ? ' current' : ''}`)
      );
    }
    const head = createEl('div', 'entry-head');
    const titleText = opts.isEducation ? item.degree : item.role;
    const orgText = opts.isEducation ? item.institution : item.org;
    const logoUrl = safeUrl(item.logoUrl || '', true);

    if (logoUrl) {
      const left = createEl('div', 'entry-head-left');
      const logo = document.createElement('img');
      logo.src = logoUrl;
      logo.alt = `${orgText} logo`;
      logo.className = 'entry-logo';
      left.appendChild(logo);
      left.appendChild(createEl('h3', '', titleText));
      head.appendChild(left);
    } else {
      head.appendChild(createEl('h3', '', titleText));
    }

    if (item.isCurrent && item.liveBadge) {
      const badges = createEl('div', 'entry-badges');
      badges.appendChild(createEl('span', 'entry-live', item.liveBadge));
      badges.appendChild(createEl('span', 'entry-date', item.dateRange || 'Present'));
      head.appendChild(badges);
    } else if (item.dateRange) {
      head.appendChild(createEl('span', 'entry-date', item.dateRange));
    }

    article.appendChild(head);
    article.appendChild(createEl('p', 'entry-org', orgText));
    article.appendChild(createEl('p', 'entry-body', opts.bodyText || item.description));

    if (opts.showTags && Array.isArray(item.tags) && item.tags.length) {
      const tagRow = createEl('div', 'tag-row small entry-tags');
      item.tags.forEach((t, idx) => {
        const tagObj = typeof t === 'string' ? { name: t, style: idx < 2 ? 'solid' : 'outline' } : t;
        tagRow.appendChild(buildTagSpan(tagObj));
      });
      article.appendChild(tagRow);
    }
    return article;
  }

  function hydratePortfolio() {
    if (!cmsData) return;

    activeOwnerName = (cmsData.profile && cmsData.profile.name) || 'Praveen Kumar U';
    activeEmail = (cmsData.contact && cmsData.contact.email) || 'praveenkumaru833@gmail.com';
    activeRoles =
      cmsData.profile && Array.isArray(cmsData.profile.roles) && cmsData.profile.roles.length
        ? cmsData.profile.roles.slice()
        : [activeOwnerName];

    // Refresh project case-study map
    Object.keys(projectDataMap).forEach((k) => delete projectDataMap[k]);
    (cmsData.projects || []).forEach((p) => {
      if (p.isPlaceholder) return;
      projectDataMap[p.id] = {
        kicker: p.kicker || 'Project Case Study',
        title: p.title,
        summary: p.summary || p.shortDescription || '',
        highlights: Array.isArray(p.highlights) ? p.highlights : [],
        tags: (p.tags || []).map((t) => (typeof t === 'string' ? t : t.name)),
        liveUrl: safeUrl(p.liveUrl || p.secondaryUrl || '', false) || '#',
        linkLabel: p.linkLabel || 'Open Link ↗',
        enableFinderTool: Boolean(p.enableFinderTool),
      };
    });

    // Global navbar & footer branding (defensive clamp keeps logoMark crisp)
    const logoMarkEl = document.querySelector('.nav-logo-mark');
    const logoTextEl = document.querySelector('.nav-logo-text');
    const safeMark =
      cmsData.meta.logoMark && cmsData.meta.logoMark.trim().length <= 4
        ? cmsData.meta.logoMark.trim().toUpperCase()
        : 'PK';
    const safeBrand =
      cmsData.meta.brandName && cmsData.meta.brandName.trim().length > 3
        ? cmsData.meta.brandName.trim()
        : activeOwnerName && activeOwnerName.trim().length > 3
          ? activeOwnerName.trim()
          : 'Praveen Kumar U';
    if (logoMarkEl) logoMarkEl.textContent = safeMark;
    if (logoTextEl) logoTextEl.textContent = safeBrand;

    const footerCopy = document.querySelector('.footer-copy');
    if (footerCopy) {
      const year = String(new Date().getFullYear());
      footerCopy.textContent = '';
      footerCopy.appendChild(document.createTextNode('© '));
      const ySpan = createEl('span', '', year);
      ySpan.id = 'current-year';
      footerCopy.appendChild(ySpan);
      footerCopy.appendChild(
        document.createTextNode(` ${cmsData.meta.brandName || activeOwnerName}. ${cmsData.meta.footerText || ''}`)
      );
    }

    const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

    // Update social links wherever present
    const ghUrl = safeUrl(cmsData.profile.githubUrl || '', false);
    const liUrl = safeUrl(cmsData.profile.linkedinUrl || '', false);
    const resUrl = safeUrl(cmsData.profile.resumeUrl || '', false);
    document.querySelectorAll('.hero-links a, .contact-social-row a').forEach((link) => {
      const label = link.textContent.trim().toLowerCase();
      if (label === 'github' && ghUrl) link.href = ghUrl;
      else if (label === 'linkedin' && liUrl) link.href = liUrl;
      else if (label === 'resume' && resUrl) link.href = resUrl;
    });

    // HOME PAGE
    if (page === '' || page === 'index.html') {
      const portraitImg = document.getElementById('hero-portrait-img');
      const portraitFallback = document.getElementById('hero-portrait-fallback');
      const portraitCaption = document.getElementById('hero-portrait-caption');
      const initials = cmsData.meta.logoMark || 'PK';

      if (portraitFallback) {
        const initEl = portraitFallback.querySelector('.portrait-initials');
        if (initEl) initEl.textContent = initials;
      }

      if (portraitImg && portraitFallback) {
        const avUrl = safeUrl(cmsData.profile.avatarUrl || '', true);
        const showFallback = () => {
          portraitImg.style.display = 'none';
          portraitFallback.style.display = 'flex';
        };
        const showImage = () => {
          portraitImg.style.display = 'block';
          portraitFallback.style.display = 'none';
        };

        portraitImg.onload = showImage;
        portraitImg.onerror = showFallback;

        if (avUrl) {
          portraitImg.alt = activeOwnerName;
          portraitImg.src = avUrl;
          if (portraitImg.complete && portraitImg.naturalWidth > 0) {
            showImage();
          } else if (portraitImg.complete && portraitImg.naturalWidth === 0) {
            showFallback();
          }
        } else {
          showFallback();
        }
      }

      if (portraitCaption) {
        const cap = (cmsData.profile.portraitCaption || '').trim();
        if (cap) {
          portraitCaption.textContent = cap;
          portraitCaption.hidden = false;
        } else {
          portraitCaption.textContent = '';
          portraitCaption.hidden = true;
        }
      }
      const statusPill = document.querySelector('.status-pill');
      if (statusPill && cmsData.profile.statusPill) {
        statusPill.textContent = '';
        const dot = createEl('span', 'status-dot');
        dot.setAttribute('aria-hidden', 'true');
        statusPill.appendChild(dot);
        statusPill.appendChild(document.createTextNode(' ' + cmsData.profile.statusPill));
      }
      const promptWord = document.querySelector('.prompt span:nth-child(2)');
      if (promptWord && cmsData.profile.promptText) promptWord.textContent = cmsData.profile.promptText;
      const heroH1 = document.querySelector('.hero h1');
      if (heroH1) heroH1.textContent = activeOwnerName;
      const typedEl = document.getElementById('typed-role');
      if (typedEl && activeRoles.length) typedEl.textContent = activeRoles[0];
      const heroDesc = document.querySelector('.hero-desc');
      if (heroDesc && cmsData.profile.bio) heroDesc.textContent = cmsData.profile.bio;

      const homeProjectGrid = document.querySelector('main .project-grid');
      if (homeProjectGrid && Array.isArray(cmsData.projects)) {
        const featured = cmsData.projects.filter((p) => p.featured && !p.isPlaceholder);
        const shown = featured.length ? featured : cmsData.projects.filter((p) => !p.isPlaceholder).slice(0, 2);
        homeProjectGrid.innerHTML = '';
        shown.forEach((p) => homeProjectGrid.appendChild(buildProjectCard(p, true)));
      }

      const homeExpEntry = document.querySelector('main .entry');
      if (homeExpEntry && Array.isArray(cmsData.experience) && cmsData.experience.length) {
        const primary = cmsData.experience.find((e) => e.isCurrent) || cmsData.experience[0];
        const nextEntry = buildEntryCard(primary, {
          timeline: false,
          bodyText: primary.snapshotDescription || primary.description,
          showTags: false,
        });
        homeExpEntry.replaceWith(nextEntry);
      }
    }

    // ABOUT PAGE
    if (page === 'about.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.about.pageSubtitle) sub.textContent = cmsData.about.pageSubtitle;

      const copy = document.querySelector('.about-copy');
      if (copy && Array.isArray(cmsData.about.paragraphs)) {
        copy.innerHTML = '';
        cmsData.about.paragraphs.forEach((p) => copy.appendChild(createEl('p', '', p)));
      }

      const aboutGrid = document.querySelector('.about-grid');
      if (aboutGrid) {
        const existingSide = aboutGrid.querySelector('.about-side');
        const oldAside = aboutGrid.querySelector('.about-meta');
        const side = createEl('div', 'about-side');

        const aboutImg = safeUrl(cmsData.about.imageUrl || '', true);
        if (aboutImg) {
          const fig = createEl('figure', 'about-photo-card');
          const img = document.createElement('img');
          img.src = aboutImg;
          img.alt = cmsData.about.imageCaption || activeOwnerName;
          fig.appendChild(img);
          if (cmsData.about.imageCaption) {
            fig.appendChild(createEl('figcaption', '', cmsData.about.imageCaption));
          }
          side.appendChild(fig);
        }

        const metaAside = createEl('aside', 'about-meta');
        metaAside.setAttribute('aria-label', 'Quick profile facts');
        (cmsData.about.facts || []).forEach((fact) => {
          const row = createEl('div', 'meta-item');
          row.appendChild(createEl('span', 'meta-label', fact.label));
          row.appendChild(
            createEl('span', `meta-value${fact.accent ? ' meta-accent' : ''}`, fact.value)
          );
          metaAside.appendChild(row);
        });
        side.appendChild(metaAside);

        if (existingSide) existingSide.replaceWith(side);
        else if (oldAside) oldAside.replaceWith(side);
        else aboutGrid.appendChild(side);
      }

      const eduSection = document.querySelectorAll('main .section')[1];
      if (eduSection && Array.isArray(cmsData.education) && cmsData.education.length) {
        eduSection.querySelectorAll('.entry').forEach((n) => n.remove());
        cmsData.education.forEach((edu) => {
          eduSection.appendChild(
            buildEntryCard(edu, {
              isEducation: true,
              timeline: false,
              bodyText: edu.aboutDescription || edu.description,
            })
          );
        });
      }

      const roadmapGrid = document.querySelector('.roadmap-grid');
      if (roadmapGrid && Array.isArray(cmsData.roadmap)) {
        roadmapGrid.innerHTML = '';
        roadmapGrid.appendChild(buildRoadmapCards(cmsData.roadmap));
      }
    }

    // SKILLS PAGE
    if (page === 'skills.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.skillsPage && cmsData.skillsPage.pageSubtitle) {
        sub.textContent = cmsData.skillsPage.pageSubtitle;
      }

      const filtersEl = document.querySelector('.skill-filters');
      const groupsEl = document.querySelector('.skills-groups');
      if (filtersEl && groupsEl && Array.isArray(cmsData.skills)) {
        filtersEl.innerHTML = '';
        const allBtn = createEl('button', 'filter-btn active', 'All');
        allBtn.type = 'button';
        allBtn.dataset.filter = 'all';
        allBtn.setAttribute('role', 'tab');
        allBtn.setAttribute('aria-selected', 'true');
        filtersEl.appendChild(allBtn);

        groupsEl.innerHTML = '';
        cmsData.skills.forEach((cat) => {
          const fBtn = createEl('button', 'filter-btn', cat.filterLabel);
          fBtn.type = 'button';
          fBtn.dataset.filter = cat.categoryKey;
          fBtn.setAttribute('role', 'tab');
          fBtn.setAttribute('aria-selected', 'false');
          filtersEl.appendChild(fBtn);

          const group = createEl('div', 'skills-group');
          group.dataset.category = cat.categoryKey;
          group.appendChild(createEl('p', 'skills-label', cat.heading));
          const tagRow = createEl('div', 'tag-row');
          (cat.items || []).forEach((sk) => tagRow.appendChild(buildTagSpan(sk)));
          group.appendChild(tagRow);
          groupsEl.appendChild(group);
        });
      }
    }

    // EXPERIENCE PAGE
    if (page === 'experience.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.experiencePage && cmsData.experiencePage.pageSubtitle) {
        sub.textContent = cmsData.experiencePage.pageSubtitle;
      }
      const timeline = document.querySelector('.timeline');
      if (timeline && Array.isArray(cmsData.experience)) {
        timeline.innerHTML = '';
        cmsData.experience.forEach((item) => {
          timeline.appendChild(buildEntryCard(item, { timeline: true, showTags: true }));
        });
      }
    }

    // PROJECTS PAGE
    if (page === 'projects.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.projectsPage && cmsData.projectsPage.pageSubtitle) {
        sub.textContent = cmsData.projectsPage.pageSubtitle;
      }
      const grid = document.querySelector('.project-grid');
      if (grid && Array.isArray(cmsData.projects)) {
        grid.innerHTML = '';
        cmsData.projects.forEach((p) => grid.appendChild(buildProjectCard(p, false)));
      }
    }

    // EDUCATION PAGE
    if (page === 'education.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.educationPage && cmsData.educationPage.pageSubtitle) {
        sub.textContent = cmsData.educationPage.pageSubtitle;
      }
      const eduSection = document.querySelectorAll('main .section')[0];
      if (eduSection && Array.isArray(cmsData.education)) {
        eduSection.querySelectorAll('.entry').forEach((n) => n.remove());
        cmsData.education.forEach((edu) => {
          eduSection.appendChild(buildEntryCard(edu, { isEducation: true, timeline: false }));
        });
      }
      const roadmapGrid = document.querySelector('.roadmap-grid');
      if (roadmapGrid && Array.isArray(cmsData.roadmap)) {
        roadmapGrid.innerHTML = '';
        roadmapGrid.appendChild(buildRoadmapCards(cmsData.roadmap));
      }
    }

    // CONTACT PAGE
    if (page === 'contact.html') {
      const sub = document.querySelector('.page-hero-sub');
      if (sub && cmsData.contact.pageSubtitle) sub.textContent = cmsData.contact.pageSubtitle;
      const info = document.querySelector('.contact-info');
      if (info) {
        const oldPhoto = info.querySelector('.contact-photo');
        if (oldPhoto) oldPhoto.remove();
        const cImg = safeUrl(cmsData.contact.imageUrl || '', true);
        if (cImg) {
          const img = document.createElement('img');
          img.src = cImg;
          img.alt = activeOwnerName;
          img.className = 'contact-photo';
          info.insertBefore(img, info.firstChild);
        }
        const prompt = info.querySelector('.contact-prompt');
        if (prompt && cmsData.contact.promptText) prompt.textContent = cmsData.contact.promptText;
        const h3 = info.querySelector('h3');
        if (h3 && cmsData.contact.heading) h3.textContent = cmsData.contact.heading;
        const desc = info.querySelector('.contact-desc');
        if (desc && cmsData.contact.description) desc.textContent = cmsData.contact.description;
        const emailChip = document.getElementById('email-text');
        if (emailChip && activeEmail) emailChip.textContent = activeEmail;
      }
    }
  }

  hydratePortfolio();

  // Live cross-tab sync if Admin updates localStorage in another tab
  if (store) {
    window.addEventListener('storage', (e) => {
      if (e.key === store.STORAGE_KEY) {
        cmsData = store.load();
        hydratePortfolio();
      }
    });
  }

  /* --------------------------------------------------------------------------
     1. Dotted Water Wave Canvas Animation
     -------------------------------------------------------------------------- */
  const waveCanvas = document.getElementById('wave-canvas');

  if (waveCanvas && waveCanvas.getContext) {
    const ctx = waveCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    let primaryRgb = '15, 118, 110';
    let secondaryRgb = '56, 189, 248';
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples = [];

    function syncWaveColors() {
      const styles = getComputedStyle(document.documentElement);
      const p = styles.getPropertyValue('--wave-rgb').trim();
      const s = styles.getPropertyValue('--wave-secondary-rgb').trim();
      if (p) primaryRgb = p;
      if (s) secondaryRgb = s;
    }

    function resizeCanvas() {
      width = Math.max(320, window.innerWidth);
      height = Math.max(320, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      waveCanvas.width = width * dpr;
      waveCanvas.height = height * dpr;
      waveCanvas.style.width = `${width}px`;
      waveCanvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawWaveFrame() {
      ctx.clearRect(0, 0, width, height);

      const cols = Math.max(28, Math.floor(width / 26));
      const rows = Math.max(16, Math.floor(height / 24));
      const spacingX = width / (cols - 1);
      const baseTop = height * 0.16;
      const depthSpan = height * 0.82;

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].radius += 5.5;
        ripples[i].strength *= 0.965;
        if (ripples[i].strength < 0.03) {
          ripples.splice(i, 1);
        }
      }

      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1);
        const perspectiveScale = 0.55 + depth * 0.8;
        const rowY = baseTop + Math.pow(depth, 1.08) * depthSpan;
        const rowAmp = 6 + depth * 16;

        for (let c = 0; c < cols; c++) {
          const x = c * spacingX;

          // Overlapping traveling water waves
          const waveA = Math.sin(c * 0.22 - time * 1.4 + r * 0.3);
          const waveB = Math.cos(c * 0.13 + time * 1.0 - r * 0.44);
          const waveC = Math.sin((c + r) * 0.16 - time * 0.85);
          let waveOffset = (waveA * 0.5 + waveB * 0.32 + waveC * 0.18) * rowAmp;

          // Interactive cursor wake + click water ripples
          let rippleBoost = 0;
          if (pointer.active) {
            const dist = Math.hypot(x - pointer.x, rowY - pointer.y);
            if (dist < 170) {
              const falloff = 1 - dist / 170;
              rippleBoost += falloff;
              waveOffset += Math.sin(dist * 0.08 - time * 4.5) * 11 * falloff;
            }
          }

          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const dist = Math.hypot(x - rp.x, rowY - rp.y);
            const ringDist = Math.abs(dist - rp.radius);
            if (ringDist < 55) {
              const ringFactor = (1 - ringDist / 55) * rp.strength;
              rippleBoost += ringFactor;
              waveOffset += Math.sin((dist - rp.radius) * 0.16) * 14 * ringFactor;
            }
          }

          const y = rowY + waveOffset;
          const crest = (waveA + waveB + 2) / 4;
          const radius = (1.05 + depth * 1.3 + crest * 0.9 + Math.min(1.5, rippleBoost) * 1.2) * (perspectiveScale * 0.8);

          const edgeFadeX = Math.sin((c / (cols - 1)) * Math.PI);
          const alpha = Math.min(
            0.52,
            (0.06 + depth * 0.22 + crest * 0.16 + Math.min(1, rippleBoost) * 0.22) * (0.4 + edgeFadeX * 0.6)
          );

          const useSecondary = (c + r) % 5 === 0 || rippleBoost > 0.3;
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
      window.requestAnimationFrame(animateWave);
    }

    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      ripples.push({ x: e.clientX, y: e.clientY, radius: 4, strength: 1 });
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      pointer.active = false;
    });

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

  if (typedRoleEl && !prefersReducedMotion && activeRoles.length > 1) {
    let roleIdx = 0;
    let charIdx = activeRoles[0].length;
    let isDeleting = false;

    const tick = () => {
      const currentPhrase = activeRoles[roleIdx] || activeRoles[0];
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
          roleIdx = (roleIdx + 1) % activeRoles.length;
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
     7. Interactive Skills Filter (Skills Page — Event Delegation)
     -------------------------------------------------------------------------- */
  const skillFiltersContainer = document.querySelector('.skill-filters');
  if (skillFiltersContainer) {
    skillFiltersContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const filter = btn.dataset.filter;

      skillFiltersContainer.querySelectorAll('.filter-btn').forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });

      document.querySelectorAll('.skills-group').forEach((group) => {
        const match = filter === 'all' || group.dataset.category === filter;
        group.classList.toggle('is-hidden', !match);
      });
    });
  }

  /* --------------------------------------------------------------------------
     8. Project Case Study Modal (Home & Projects Pages)
     -------------------------------------------------------------------------- */
  const projectData = projectDataMap;

  const modal = document.getElementById('project-modal');
  const modalKicker = document.getElementById('modal-kicker');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalHighlights = document.getElementById('modal-highlights');
  const modalTags = document.getElementById('modal-tags');
  const modalLiveLink = document.getElementById('modal-live-link');
  const modalFinder = document.getElementById('modal-finder');
  const finderUsername = document.getElementById('finder-username');
  const finderSearchBtn = document.getElementById('finder-search-btn');
  const finderResult = document.getElementById('finder-result');
  const modalCloseX = document.getElementById('modal-close');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  let lastFocusedTrigger = null;

  async function lookupGitHubUser(username) {
    if (!finderResult) return;
    const clean = username.trim();
    if (!clean) {
      finderResult.textContent = 'Please enter a GitHub username.';
      return;
    }

    finderResult.textContent = 'Searching GitHub API...';
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        finderResult.textContent = res.status === 404 ? `User "${clean}" not found.` : `GitHub API returned ${res.status}.`;
        return;
      }
      const user = await res.json();
      finderResult.innerHTML = '';

      const card = document.createElement('div');
      card.className = 'modal-finder-card';

      const img = document.createElement('img');
      img.src = user.avatar_url;
      img.alt = `${user.login} avatar`;

      const meta = document.createElement('div');
      meta.className = 'modal-finder-meta';

      const nameEl = document.createElement('strong');
      nameEl.textContent = user.name || user.login;

      const statsEl = document.createElement('span');
      statsEl.textContent = `@${user.login} · ${user.public_repos} repos · ${user.followers} followers`;

      meta.appendChild(nameEl);
      meta.appendChild(statsEl);
      card.appendChild(img);
      card.appendChild(meta);
      finderResult.appendChild(card);
    } catch (err) {
      finderResult.textContent = 'Unable to reach GitHub API right now.';
    }
  }

  if (finderSearchBtn && finderUsername) {
    finderSearchBtn.addEventListener('click', () => lookupGitHubUser(finderUsername.value));
    finderUsername.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        lookupGitHubUser(finderUsername.value);
      }
    });
  }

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

    if (modalFinder) {
      modalFinder.hidden = !data.enableFinderTool;
      if (finderResult) finderResult.textContent = '';
    }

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

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.project-detail-btn');
    if (btn) {
      openProjectModal(btn.dataset.projectId, btn);
    }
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
        showToast(`Copy failed — use ${activeEmail}`);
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
      const mailtoBody = encodeURIComponent(`Hi ${activeOwnerName.split(' ')[0]},\n\n${message}\n\nBest regards,\n${name}`);
      window.location.href = `mailto:${activeEmail}?subject=${mailtoSubject}&body=${mailtoBody}`;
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
