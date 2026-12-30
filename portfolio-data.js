/**
 * Praveen Kumar U — Shared Portfolio Data Store
 * Stores default portfolio content and persists Admin edits in localStorage.
 * Exported from admin.html to make changes permanent across deployments.
 */

(function (global) {
  'use strict';

  var STORAGE_KEY = 'pk_portfolio_data_v1';

  var DEFAULT_DATA = {
    meta: {
      brandName: 'Praveen Kumar U',
      logoMark: 'PK',
      footerText: 'Built with HTML, CSS & JavaScript.',
      updatedAt: '2026-12-30T00:00:00.000Z',
    },
    profile: {
      name: 'Praveen Kumar U',
      avatarUrl: 'profile.jpg',
      portraitCaption: '',
      statusPill: 'Web Dev Intern @ Upstars Softech · Bengaluru',
      promptText: 'whoami',
      roles: [
        'Web Development Intern & Final-year CSE Student',
        'Building Web Apps with HTML, CSS & JavaScript',
        'Interning at Upstars Softech Private Limited, Bengaluru',
      ],
      bio: 'Currently a 3-month Web Development Intern at Upstars Softech Private Limited in Bengaluru. I build clean web interfaces with HTML, CSS, and JavaScript on my path toward full-stack MERN engineering.',
      githubUrl: 'https://github.com/praveenkumaru833-beep',
      linkedinUrl: 'https://www.linkedin.com/in/praveen-kumar-u-89a236349/',
      resumeUrl: 'resume.pdf',
    },
    about: {
      pageSubtitle:
        'Final-year Computer Science & Engineering student building practical web applications step by step.',
      imageUrl: '',
      imageCaption: '',
      paragraphs: [
        "I'm a final-year Computer Science and Engineering student at SRM Madurai College for Engineering and Technology. I'm learning the MERN stack from the ground up — HTML and CSS first, JavaScript next, then React and Node.js — and building projects at every stage instead of only following tutorials.",
        'After completing a one-month full-stack summer internship at White & Box Tech Products & Services in mid-2026, I am currently working as a three-month Web Development Intern at Upstars Softech Private Limited in Bengaluru.',
        'Building real projects like my GitHub Profile Finder and this multi-page portfolio keeps me focused on clean code, responsive layouts, and solid JavaScript fundamentals.',
      ],
      facts: [
        {
          id: 'fact-role',
          label: 'Current Role',
          value: 'Web Dev Intern @ Upstars Softech',
          accent: true,
        },
        {
          id: 'fact-location',
          label: 'Location',
          value: 'Bengaluru, India',
          accent: false,
        },
        {
          id: 'fact-degree',
          label: 'Degree',
          value: 'B.E. CSE (Final Year)',
          accent: false,
        },
        {
          id: 'fact-stack',
          label: 'Target Stack',
          value: 'MERN Full Stack',
          accent: false,
        },
      ],
    },
    skillsPage: {
      pageSubtitle:
        'Core web technologies I work with daily, active JavaScript focus areas, and full-stack exposure from internships.',
    },
    skills: [
      {
        id: 'skill-cat-core',
        categoryKey: 'core',
        filterLabel: 'Core',
        heading: 'Comfortable with',
        items: [
          { id: 'sk-html', name: 'HTML5', style: 'solid', iconUrl: '' },
          { id: 'sk-css', name: 'CSS3', style: 'solid', iconUrl: '' },
          { id: 'sk-responsive', name: 'Responsive Design', style: 'solid', iconUrl: '' },
          { id: 'sk-git', name: 'Git & GitHub', style: 'solid', iconUrl: '' },
        ],
      },
      {
        id: 'skill-cat-learning',
        categoryKey: 'learning',
        filterLabel: 'Active Focus',
        heading: 'Building depth through projects & internship',
        items: [
          { id: 'sk-js', name: 'JavaScript (ES6+)', style: 'solid', iconUrl: '' },
          { id: 'sk-dom', name: 'DOM Manipulation', style: 'outline', iconUrl: '' },
          { id: 'sk-api', name: 'REST APIs (Fetch)', style: 'outline', iconUrl: '' },
          { id: 'sk-canvas', name: 'Canvas Animations', style: 'outline', iconUrl: '' },
        ],
      },
      {
        id: 'skill-cat-exposure',
        categoryKey: 'exposure',
        filterLabel: 'Internship Stack',
        heading: 'Exposure from full-stack internship',
        items: [
          { id: 'sk-react', name: 'React', style: 'outline', iconUrl: '' },
          { id: 'sk-ts', name: 'TypeScript', style: 'outline', iconUrl: '' },
          { id: 'sk-node', name: 'Node.js', style: 'outline', iconUrl: '' },
          { id: 'sk-express', name: 'Express.js', style: 'outline', iconUrl: '' },
          { id: 'sk-mongo', name: 'MongoDB', style: 'outline', iconUrl: '' },
        ],
      },
    ],
    experiencePage: {
      pageSubtitle:
        'Hands-on industry training in Bengaluru building responsive web applications and full-stack platforms.',
    },
    experience: [
      {
        id: 'exp-upstars',
        role: 'Web Development Intern',
        org: 'Upstars Softech Private Limited, Bengaluru',
        dateRange: 'Present',
        liveBadge: 'Current · 3 Months',
        isCurrent: true,
        logoUrl: '',
        snapshotDescription:
          'Currently completing a three-month Web Development internship, contributing to responsive frontend web interfaces and interactive features using HTML, CSS, and JavaScript.',
        description:
          'Currently pursuing a three-month Web Development internship in Bengaluru. Working on responsive web development tasks, building structured UI layouts, and implementing interactive frontend functionality using HTML, CSS, and JavaScript.',
        tags: ['HTML5', 'CSS3', 'JavaScript', 'Responsive UI'],
      },
      {
        id: 'exp-whitebox',
        role: 'Full Stack Web Development Intern',
        org: 'White & Box Tech Products & Services, Bengaluru',
        dateRange: 'Jun – Jul 2026',
        liveBadge: '',
        isCurrent: false,
        logoUrl: '',
        snapshotDescription: '',
        description:
          'Worked on SRM EventNexus, a full-stack event management platform, as part of a one-month summer internship program. Contributed to a MERN-based application using React, TypeScript, Node.js, Express, and MongoDB, with real-time features and third-party API integration.',
        tags: ['React', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB'],
      },
    ],
    projectsPage: {
      pageSubtitle:
        'Practical applications built with HTML, CSS, JavaScript, and public REST APIs.',
    },
    projects: [
      {
        id: 'github-finder',
        title: 'GitHub Profile Finder',
        badge: 'JavaScript',
        kicker: 'JavaScript Project · REST API',
        imageUrl: '',
        previewStyle: 'finder-mock',
        shortDescription:
          'A web application built with HTML, CSS, and vanilla JavaScript that fetches live user data from the GitHub REST API, displaying profile details, follower metrics, and public repositories.',
        homeDescription:
          'Interactive web app built with HTML, CSS, and JavaScript to look up any GitHub user via the GitHub API and display profile stats and repositories.',
        summary:
          'A responsive search tool built with HTML, CSS, and vanilla JavaScript that queries the GitHub REST API to look up developer profiles in real time.',
        highlights: [
          'Searches any GitHub username dynamically using the Fetch API and async/await.',
          'Displays avatar, bio, location, followers/following counts, and public repository metrics.',
          'Includes clean empty-state handling and user-not-found error states.',
          'Styled with responsive CSS layouts for desktop and mobile screens.',
        ],
        tags: [
          { name: 'HTML5', style: 'solid' },
          { name: 'CSS3', style: 'solid' },
          { name: 'JavaScript', style: 'solid' },
          { name: 'GitHub API', style: 'outline' },
        ],
        liveUrl: 'https://github.com/praveenkumaru833-beep',
        linkLabel: 'View on GitHub ↗',
        secondaryUrl: 'https://github.com/praveenkumaru833-beep',
        secondaryLabel: 'GitHub ↗',
        featured: true,
        isPlaceholder: false,
        progressPct: 100,
        enableFinderTool: true,
      },
      {
        id: 'portfolio',
        title: 'Personal Portfolio Website',
        badge: 'Featured',
        kicker: 'Featured Project · Multi-Page Site',
        imageUrl: 'project-portfolio.png',
        previewStyle: 'image',
        shortDescription:
          'Multi-page portfolio built from scratch with HTML, CSS, and vanilla JavaScript—featuring a dotted water wave canvas, light/dark themes, and interactive UI components.',
        homeDescription:
          'Multi-page responsive developer portfolio featuring a canvas dotted water wave animation, light/dark themes, and vanilla JS interactivity.',
        summary:
          'A multi-page responsive developer portfolio engineered from scratch with semantic HTML, a custom light/dark CSS variable system, and modular vanilla JavaScript.',
        highlights: [
          'Interactive HTML5 Canvas dotted water wave animation with cursor ripple feedback.',
          'Dedicated individual pages for Home, About, Skills, Experience, Projects, Education, and Contact.',
          'Light/dark theme switcher with localStorage persistence and reduced-motion support.',
          'Interactive skill filters, project case-study modal, email clipboard copy, and contact composer.',
        ],
        tags: [
          { name: 'HTML5', style: 'solid' },
          { name: 'CSS3', style: 'solid' },
          { name: 'JavaScript', style: 'solid' },
        ],
        liveUrl: 'https://praveen-portfolio-2026.netlify.app/',
        linkLabel: 'Open Live Site ↗',
        secondaryUrl: 'https://praveen-portfolio-2026.netlify.app/',
        secondaryLabel: 'Live site ↗',
        featured: true,
        isPlaceholder: false,
        progressPct: 100,
        enableFinderTool: false,
      },
      {
        id: 'mern-milestone',
        title: 'Full-Stack MERN Application',
        badge: 'Next Milestone',
        kicker: 'MERN Stack',
        imageUrl: '',
        previewStyle: 'image',
        shortDescription:
          'Next up on my roadmap: building an end-to-end React, Node.js, Express, and MongoDB application following my JavaScript projects and Bengaluru internships.',
        homeDescription: '',
        summary: '',
        highlights: [],
        tags: [
          { name: 'React', style: 'outline' },
          { name: 'Node.js', style: 'outline' },
          { name: 'Express', style: 'outline' },
          { name: 'MongoDB', style: 'outline' },
        ],
        liveUrl: '',
        linkLabel: '',
        secondaryUrl: '',
        secondaryLabel: '',
        featured: false,
        isPlaceholder: true,
        progressPct: 65,
        enableFinderTool: false,
      },
    ],
    educationPage: {
      pageSubtitle:
        'Academic foundation in Computer Science and Engineering paired with self-driven web development projects.',
    },
    education: [
      {
        id: 'edu-srm',
        degree: 'B.E. Computer Science and Engineering',
        institution: 'SRM Madurai College for Engineering and Technology',
        dateRange: 'Final year',
        logoUrl: '',
        aboutDescription:
          'Pursuing an undergraduate degree in Computer Science and Engineering with hands-on focus on web technologies, data structures, and full-stack software development.',
        description:
          'Completing my Bachelor of Engineering in Computer Science and Engineering, combining core CS fundamentals with hands-on web development internships and practical JavaScript projects.',
      },
    ],
    roadmap: [
      {
        id: 'road-1',
        stage: 'Stage 01 · Solid',
        title: 'HTML5 & CSS3',
        description:
          'Semantic markup, Flexbox, CSS Grid, responsive layouts, custom properties, and theme systems.',
        imageUrl: '',
      },
      {
        id: 'road-2',
        stage: 'Stage 02 · Active',
        title: 'JavaScript & APIs',
        description:
          'DOM manipulation, async/fetch workflows, Canvas animations, and projects like GitHub Profile Finder.',
        imageUrl: '',
      },
      {
        id: 'road-3',
        stage: 'Stage 03 · Next',
        title: 'MERN Stack',
        description:
          'Deepening internship exposure to React, Node.js, Express.js, and MongoDB into standalone apps.',
        imageUrl: '',
      },
    ],
    contact: {
      pageSubtitle:
        'Open to collaborating on web projects, sharing feedback, and connecting for junior developer roles.',
      promptText: '> contact --praveen',
      heading: "Let's connect",
      description:
        'Currently based in Bengaluru during my Web Development internship at Upstars Softech Private Limited. Feel free to copy my email or send a message directly.',
      email: 'praveenkumaru833@gmail.com',
      imageUrl: '',
    },
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function isPlainObject(val) {
    return val !== null && typeof val === 'object' && !Array.isArray(val);
  }

  function mergeWithDefaults(defaults, saved) {
    if (!isPlainObject(saved)) return deepClone(defaults);
    var out = deepClone(defaults);
    Object.keys(saved).forEach(function (key) {
      if (!(key in defaults)) return;
      var defVal = defaults[key];
      var savVal = saved[key];
      if (Array.isArray(defVal)) {
        out[key] = Array.isArray(savVal) ? deepClone(savVal) : deepClone(defVal);
      } else if (isPlainObject(defVal)) {
        out[key] = isPlainObject(savVal) ? mergeWithDefaults(defVal, savVal) : deepClone(defVal);
      } else if (typeof savVal === typeof defVal || (defVal === '' && typeof savVal === 'string')) {
        out[key] = savVal;
      }
    });
    return out;
  }

  function sanitizeUrl(url, allowDataImage) {
    if (typeof url !== 'string') return '';
    var trimmed = url.trim();
    if (!trimmed) return '';
    if (allowDataImage && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(trimmed)) {
      return trimmed;
    }
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
      return trimmed;
    }
    if (/^(?!\/\/|[a-z]+:)[a-zA-Z0-9._\-\/]+(\?[a-zA-Z0-9._\-=&%]+)?(#[a-zA-Z0-9._\-]+)?$/.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  function repairShiftedProfile(data) {
    if (!isPlainObject(data)) return data;
    var meta = data.meta || {};
    var prof = data.profile || {};
    var shifted =
      (typeof meta.logoMark === 'string' && meta.logoMark.trim().length > 4) ||
      (typeof meta.brandName === 'string' && meta.brandName.trim() === 'PK') ||
      (typeof prof.statusPill === 'string' && prof.statusPill.trim() === 'whoami');
    if (shifted) {
      meta.brandName = DEFAULT_DATA.meta.brandName;
      meta.logoMark = DEFAULT_DATA.meta.logoMark;
      prof.name = DEFAULT_DATA.profile.name;
      prof.statusPill = DEFAULT_DATA.profile.statusPill;
      prof.promptText = DEFAULT_DATA.profile.promptText;
      if (prof.portraitCaption === DEFAULT_DATA.profile.name) {
        prof.portraitCaption = '';
      }
      data.meta = meta;
      data.profile = prof;
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {}
    }
    return data;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_DATA);
      var parsed = JSON.parse(raw);
      return repairShiftedProfile(mergeWithDefaults(DEFAULT_DATA, parsed));
    } catch (err) {
      return deepClone(DEFAULT_DATA);
    }
  }

  function save(data) {
    var payload = mergeWithDefaults(DEFAULT_DATA, data);
    payload.meta.updatedAt = new Date().toISOString();
    var json = JSON.stringify(payload);
    global.localStorage.setItem(STORAGE_KEY, json);
    return payload;
  }

  function reset() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // ignore
    }
    return deepClone(DEFAULT_DATA);
  }

  function hasCustomData() {
    try {
      return Boolean(global.localStorage.getItem(STORAGE_KEY));
    } catch (err) {
      return false;
    }
  }

  function getStorageStats() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY) || '';
      var bytes = new Blob([raw]).size;
      var approxLimit = 5 * 1024 * 1024;
      return {
        bytes: bytes,
        kb: (bytes / 1024).toFixed(1),
        limitMb: '5.0',
        percent: Math.min(100, Number(((bytes / approxLimit) * 100).toFixed(1))),
      };
    } catch (err) {
      return { bytes: 0, kb: '0.0', limitMb: '5.0', percent: 0 };
    }
  }

  function createId(prefix) {
    return (
      (prefix || 'item') +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function buildExportScript(data) {
    var clean = mergeWithDefaults(DEFAULT_DATA, data);
    clean.meta.updatedAt = new Date().toISOString();
    var serialized = JSON.stringify(clean, null, 2);
    return (
      '/**\n' +
      ' * Praveen Kumar U — Shared Portfolio Data Store\n' +
      ' * Exported from admin.html on ' +
      clean.meta.updatedAt +
      '\n' +
      ' */\n\n' +
      '(function (global) {\n' +
      "  'use strict';\n\n" +
      "  var STORAGE_KEY = '" +
      STORAGE_KEY +
      "';\n\n" +
      '  var DEFAULT_DATA = ' +
      serialized.replace(/\n/g, '\n  ') +
      ';\n\n' +
      '  ' +
      deepClone.toString() +
      '\n\n' +
      '  ' +
      isPlainObject.toString() +
      '\n\n' +
      '  ' +
      mergeWithDefaults.toString() +
      '\n\n' +
      '  ' +
      sanitizeUrl.toString() +
      '\n\n' +
      '  ' +
      repairShiftedProfile.toString() +
      '\n\n' +
      '  ' +
      load.toString() +
      '\n\n' +
      '  ' +
      save.toString() +
      '\n\n' +
      '  ' +
      reset.toString() +
      '\n\n' +
      '  ' +
      hasCustomData.toString() +
      '\n\n' +
      '  ' +
      getStorageStats.toString() +
      '\n\n' +
      '  ' +
      createId.toString() +
      '\n\n' +
      '  ' +
      buildExportScript.toString() +
      '\n\n' +
      '  global.PortfolioStore = {\n' +
      '    STORAGE_KEY: STORAGE_KEY,\n' +
      '    DEFAULT_DATA: DEFAULT_DATA,\n' +
      '    load: load,\n' +
      '    save: save,\n' +
      '    reset: reset,\n' +
      '    hasCustomData: hasCustomData,\n' +
      '    getStorageStats: getStorageStats,\n' +
      '    sanitizeUrl: sanitizeUrl,\n' +
      '    createId: createId,\n' +
      '    deepClone: deepClone,\n' +
      '    mergeWithDefaults: mergeWithDefaults,\n' +
      '    buildExportScript: buildExportScript,\n' +
      '  };\n' +
      '})(window);\n'
    );
  }

  global.PortfolioStore = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_DATA: DEFAULT_DATA,
    load: load,
    save: save,
    reset: reset,
    hasCustomData: hasCustomData,
    getStorageStats: getStorageStats,
    sanitizeUrl: sanitizeUrl,
    createId: createId,
    deepClone: deepClone,
    mergeWithDefaults: mergeWithDefaults,
    buildExportScript: buildExportScript,
  };
})(window);
