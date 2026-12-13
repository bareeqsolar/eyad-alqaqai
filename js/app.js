/**
 * ============================================================================
 * EYAD AL-QA'QA'I — BAREEQ FLAGSHIP PORTFOLIO ENGINE (v3, Vanilla ES6+)
 * ============================================================================
 * Features:
 * - Dual Theme Engine (Dark Obsidian Forest & Gold / Light Sunlit Alabaster & Forest)
 * - Full Bilingual Engine (Arabic RTL / English LTR) with Smart Pre-Fill Sync
 * - Top Gradient Scroll Progress Bar + Navbar ScrollSpy
 * - Delegated Cursor Spotlight Tracking on .studio-card elements
 * - 1-Click Phone Number Copy with visual feedback
 * - Animated KPI Counters with Bareeq Icons & Gradient Values
 * - Single-Row Filterable 6-Domain Solar Skills Matrix
 * - Editorial Photography Projects Gallery + Pinned-Footer Dossier Modal
 * - Interactive Solar Quick Estimator + Animated Energy-Flow Live SLD SVG
 * - RFQ Form -> Formatted WhatsApp Engineering Brief (01277946856)
 * ============================================================================
 */

(function () {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  // --------------------------------------------------------------------------
  // APPLICATION STATE
  // --------------------------------------------------------------------------
  const state = {
    theme: localStorage.getItem('eyad_theme') || 'dark',
    lang: localStorage.getItem('eyad_lang') || 'ar',
    activeSkillDomain: 'all',
    activeProjectFilter: 'all',
    activeModalProjectId: null,
    prefillSource: null, // null | 'estimator' | { type: 'project', projectId: string }
    estimator: {
      mode: 'on-grid', // 'on-grid' | 'pumping'
      value: 20,       // kW or HP
      panelWatt: 630,  // 600 | 630 | 700
      lastSummaryAr: '',
      lastSummaryEn: '',
    },
    kpiAnimated: false,
  };

  // --------------------------------------------------------------------------
  // HELPERS
  // --------------------------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function getNested(obj, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : ''), obj);
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function currentCopy() {
    return DATA[state.lang] || DATA.ar;
  }

  // --------------------------------------------------------------------------
  // 1. THEME ENGINE (DARK OBSIDIAN / LIGHT ALABASTER)
  // --------------------------------------------------------------------------
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('eyad_theme', state.theme);

    const iconEl = $('#theme-icon');
    if (iconEl) {
      iconEl.setAttribute('data-lucide', state.theme === 'dark' ? 'sun' : 'moon');
      refreshIcons();
    }
  }

  // --------------------------------------------------------------------------
  // 2. BILINGUAL ENGINE (ARABIC RTL / ENGLISH LTR)
  // --------------------------------------------------------------------------
  function applyLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'ar';
    const isAr = state.lang === 'ar';
    const copy = currentCopy();

    document.documentElement.setAttribute('lang', state.lang);
    document.documentElement.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    localStorage.setItem('eyad_lang', state.lang);

    document.title = copy.meta.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', copy.meta.description);

    const langBtnLabel = $('#lang-toggle-label');
    if (langBtnLabel) langBtnLabel.textContent = isAr ? 'EN' : 'AR';

    const setText = (id, val) => {
      const el = $(id);
      if (el) el.textContent = val;
    };
    setText('#nav-brand-name', copy.brand.name);
    setText('#nav-brand-role', copy.brand.role);
    setText('#drawer-brand-name', copy.brand.name);
    setText('#footer-brand-name', copy.brand.name);
    setText('#footer-copyright-name', copy.brand.name);
    setText('#footer-year', String(new Date().getFullYear()));

    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = getNested(copy, key);
      if (typeof val === 'string') el.textContent = val;
    });

    const emailCard = $('#contact-email-card');
    const emailText = $('#contact-email-text');
    if (emailCard && emailText) {
      emailCard.href = `mailto:${DATA.profile.email}`;
      emailText.textContent = DATA.profile.email;
    }
    const li = $('#social-linkedin');
    const gh = $('#social-github');
    if (li) li.href = DATA.profile.linkedin;
    if (gh) gh.href = DATA.profile.github;

    renderHeroBadges();
    renderKPIs();
    renderAbout();
    renderSkills();
    renderProjects();
    renderEstimatorUI();
    renderProcess();
    renderFormLocalization();
    syncPrefilledContactNotes();

    if (state.activeModalProjectId) {
      openProjectModal(state.activeModalProjectId);
    }

    refreshIcons();
    revealVisibleNow();
  }

  // --------------------------------------------------------------------------
  // 3. PORTRAIT, MARQUEE & HERO BADGES
  // --------------------------------------------------------------------------
  function initPortrait() {
    const img = $('#hero-portrait-img');
    const fallback = $('#hero-portrait-fallback');
    if (!img || !fallback) return;

    img.src = DATA.profile.imagePath;
    img.addEventListener('error', () => {
      img.classList.add('hidden');
      fallback.classList.remove('hidden');
    });
    img.addEventListener('load', () => {
      img.classList.remove('hidden');
      fallback.classList.add('hidden');
    });
  }

  function renderHeroBadges() {
    const container = $('#hero-badges');
    if (!container) return;
    const copy = currentCopy();
    container.innerHTML = copy.hero.badges
      .map(
        (badge, idx) => `
        <span class="px-2.5 py-1 text-[11px] font-medium ${idx % 2 === 0 ? 'badge-emerald' : 'badge-gold'}">
          ${badge}
        </span>`
      )
      .join('');
  }

  function renderMarquee() {
    const track = $('#marquee-track');
    if (!track || !Array.isArray(DATA.marqueeItems)) return;
    const sequence = DATA.marqueeItems
      .map(
        (item) => `
        <span class="inline-flex items-center gap-6 px-6 font-metric text-xs font-medium tracking-[0.22em] text-sub uppercase">
          <span>${item}</span>
          <span class="w-1.5 h-1.5 rotate-45 bg-[var(--brand-gold)] opacity-80"></span>
        </span>`
      )
      .join('');
    track.innerHTML = sequence + sequence;
  }

  // --------------------------------------------------------------------------
  // 4. IMPACT KPI STRIP WITH BAREEQ ICONS & GRADIENT COUNTERS
  // --------------------------------------------------------------------------
  function renderKPIs() {
    const container = $('#kpi-strip');
    if (!container) return;

    container.innerHTML = DATA.kpis
      .map((kpi) => {
        const displayVal = state.kpiAnimated
          ? formatKpiValue(kpi.value, kpi.decimals) + kpi.suffix
          : '0' + kpi.suffix;
        const badgeClass = kpi.accent === 'gold' ? 'badge-gold' : 'badge-emerald';
        return `
          <div class="p-4 sm:p-5 flex flex-col justify-between gap-2">
            <div class="flex items-center justify-between gap-2">
              <div class="font-metric font-bold text-2xl sm:text-3xl text-brand-gradient ltr-inline" data-kpi-id="${kpi.id}">
                ${displayVal}
              </div>
              <div class="w-7 h-7 ${badgeClass} flex items-center justify-center shrink-0">
                <i data-lucide="${kpi.icon}" class="w-3.5 h-3.5" stroke-width="1.8"></i>
              </div>
            </div>
            <div>
              <p class="text-xs sm:text-sm font-semibold text-main">${kpi.label[state.lang]}</p>
              <p class="text-[11px] text-dim mt-0.5">${kpi.sub[state.lang]}</p>
            </div>
          </div>`;
      })
      .join('');
  }

  function formatKpiValue(val, decimals) {
    return decimals > 0
      ? val.toFixed(decimals)
      : Math.round(val).toLocaleString('en-US');
  }

  function animateKPIs() {
    if (state.kpiAnimated) return;
    state.kpiAnimated = true;

    const duration = 1100;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      DATA.kpis.forEach((kpi) => {
        const el = document.querySelector(`[data-kpi-id="${kpi.id}"]`);
        if (!el) return;
        const current = kpi.value * eased;
        el.textContent = formatKpiValue(current, kpi.decimals) + kpi.suffix;
      });

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  // --------------------------------------------------------------------------
  // 5. ABOUT SECTION (STANDARDS STRIP + BRAND PILLARS)
  // --------------------------------------------------------------------------
  function renderAbout() {
    const copy = currentCopy();
    const paraContainer = $('#about-paragraphs');
    const pillarContainer = $('#about-pillars');
    const standardsContainer = $('#about-standards');

    if (standardsContainer && Array.isArray(copy.about.standards)) {
      standardsContainer.innerHTML = copy.about.standards
        .map(
          (std, idx) => `
          <span class="px-2.5 py-1 text-[11px] font-metric font-semibold ltr-inline ${
            idx % 2 === 0 ? 'badge-emerald' : 'badge-gold'
          }">${std}</span>`
        )
        .join('');
    }

    if (paraContainer) {
      paraContainer.innerHTML = copy.about.paragraphs
        .map((p) => `<p>${p}</p>`)
        .join('');
    }

    if (pillarContainer) {
      pillarContainer.innerHTML = copy.about.pillars
        .map(
          (item, idx) => `
          <div class="studio-card p-5 space-y-2">
            <span class="font-metric text-xs font-bold ${idx % 2 === 0 ? 'text-brand-gold' : 'text-brand-emerald'}">${item.code}</span>
            <h3 class="font-display font-bold text-base text-main">${item.title}</h3>
            <p class="text-xs sm:text-sm text-sub leading-relaxed">${item.desc}</p>
          </div>`
        )
        .join('');
    }
  }

  // --------------------------------------------------------------------------
  // 6. COMPREHENSIVE SOLAR SKILLS MATRIX (SINGLE-ROW TABS + SPOTLIGHT GRID)
  // --------------------------------------------------------------------------
  function renderSkills() {
    const copy = currentCopy();
    const tabsEl = $('#skills-tabs');
    const gridEl = $('#skills-grid');
    if (!tabsEl || !gridEl) return;

    const tabs = [
      { id: 'all', label: copy.skills.allTab },
      ...copy.skills.domains.map((d) => ({
        id: d.id,
        label: `<span class="font-metric opacity-70 me-1">${d.code}</span>${d.shortTitle}`,
      })),
    ];

    tabsEl.innerHTML = tabs
      .map(
        (t) => `
        <button
          type="button"
          role="tab"
          aria-selected="${state.activeSkillDomain === t.id}"
          data-skill-tab="${t.id}"
          class="filter-pill px-4 py-2 text-xs sm:text-sm font-medium shrink-0 ${
            state.activeSkillDomain === t.id ? 'active' : ''
          }"
        >
          ${t.label}
        </button>`
      )
      .join('');

    const visibleDomains =
      state.activeSkillDomain === 'all'
        ? copy.skills.domains
        : copy.skills.domains.filter((d) => d.id === state.activeSkillDomain);

    gridEl.className =
      visibleDomains.length === 1
        ? 'grid grid-cols-1 gap-5'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';

    gridEl.innerHTML = visibleDomains
      .map((d, idx) => {
        const iconBadge = idx % 2 === 0 ? 'badge-gold' : 'badge-emerald';
        return `
        <article class="studio-card p-6 flex flex-col justify-between gap-5">
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <div class="w-10 h-10 ${iconBadge} flex items-center justify-center">
                <i data-lucide="${d.icon}" class="w-5 h-5" stroke-width="1.6"></i>
              </div>
              <span class="font-metric text-xs font-bold text-brand-gold">${d.code}</span>
            </div>

            <div>
              <h3 class="font-display font-bold text-lg text-main mb-1.5">${d.title}</h3>
              <p class="text-xs sm:text-sm text-sub leading-relaxed">${d.summary}</p>
            </div>

            <ul class="space-y-2.5 pt-3 border-t hairline-border">
              ${d.items
                .map(
                  (item) => `
                <li class="flex items-start gap-2.5 text-xs sm:text-sm text-sub leading-relaxed">
                  <span class="mt-2 w-1.5 h-1.5 bg-[var(--brand-emerald)] shrink-0"></span>
                  <span>${item}</span>
                </li>`
                )
                .join('')}
            </ul>
          </div>

          <div class="flex flex-wrap gap-1.5 pt-4 border-t hairline-border">
            ${d.tags.map((tag) => `<span class="tech-tag font-metric ltr-inline">${tag}</span>`).join('')}
          </div>
        </article>`;
      })
      .join('');

    $$('[data-skill-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSkillDomain = btn.getAttribute('data-skill-tab');
        renderSkills();
        refreshIcons();
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. FEATURED PROJECTS PHOTOGRAPHY GALLERY + ARCHITECTURAL DOSSIER MODAL
  // --------------------------------------------------------------------------
  function renderProjects() {
    const copy = currentCopy();
    const filtersEl = $('#project-filters');
    const gridEl = $('#projects-grid');
    if (!filtersEl || !gridEl) return;

    filtersEl.innerHTML = copy.projects.filters
      .map(
        (f) => `
        <button
          type="button"
          data-project-filter="${f.id}"
          class="filter-pill px-4 py-2 text-xs sm:text-sm font-medium ${
            state.activeProjectFilter === f.id ? 'active' : ''
          }"
        >
          ${f.label}
        </button>`
      )
      .join('');

    const visibleProjects =
      state.activeProjectFilter === 'all'
        ? copy.projects.items
        : copy.projects.items.filter((p) => p.category === state.activeProjectFilter);

    gridEl.innerHTML = visibleProjects
      .map(
        (p) => `
        <article
          data-open-project="${p.id}"
          tabindex="0"
          role="button"
          class="studio-card flex flex-col justify-between cursor-pointer group focus:outline-none focus:border-[var(--brand-gold)]"
        >
          <div>
            <!-- Editorial Project Photograph -->
            <div class="project-photo-wrap">
              <img
                src="${p.image}"
                alt="${p.title}"
                class="project-photo"
                loading="lazy"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-[#040806]/85 via-transparent to-[#040806]/40 pointer-events-none"></div>
              <div class="absolute top-3 inset-x-3 flex items-center justify-between gap-2 text-[11px] font-metric">
                <span class="px-2 py-0.5 bg-[#040806]/85 border border-[#22C55E]/50 text-[#4ADE80] font-semibold">${p.code}</span>
                <span class="px-2 py-0.5 bg-[#040806]/85 border border-[#FACC15]/55 text-[#FDE047] font-bold ltr-inline">${p.capacity}</span>
              </div>
              <div class="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] text-white/95 font-medium">
                <span class="inline-flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#22C55E]"></span>
                  <span>${p.categoryLabel}</span>
                </span>
              </div>
            </div>

            <!-- Card Body -->
            <div class="p-5 sm:p-6 space-y-2.5">
              <h3 class="font-display font-bold text-lg sm:text-xl text-main leading-snug group-hover:text-[var(--brand-gold)] transition-colors">
                ${p.title}
              </h3>
              <p class="text-xs sm:text-sm text-sub leading-relaxed">${p.summary}</p>
            </div>
          </div>

          <!-- Card Footer Metrics -->
          <div class="px-5 sm:px-6 pb-5 pt-3.5 border-t hairline-border space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <p class="text-[11px] text-dim">${copy.projects.modal.capacity}</p>
                <p class="font-metric font-bold text-sm text-brand-gold ltr-inline mt-0.5">${p.capacity}</p>
              </div>
              <div>
                <p class="text-[11px] text-dim">${copy.projects.modal.annualYield}</p>
                <p class="text-xs font-semibold text-brand-emerald ltr-inline mt-0.5">${p.annualYield}</p>
              </div>
            </div>

            <div class="pt-3 border-t hairline-border flex items-center justify-between text-xs font-semibold text-main group-hover:text-[var(--brand-gold)] transition-colors">
              <span>${copy.projects.viewDetails}</span>
              <i data-lucide="arrow-up-right" class="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" stroke-width="1.8"></i>
            </div>
          </div>
        </article>`
      )
      .join('');

    $$('[data-project-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeProjectFilter = btn.getAttribute('data-project-filter');
        renderProjects();
        refreshIcons();
      });
    });

    $$('[data-open-project]').forEach((card) => {
      const id = card.getAttribute('data-open-project');
      card.addEventListener('click', () => openProjectModal(id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectModal(id);
        }
      });
    });
  }

  function openProjectModal(projectId) {
    const copy = currentCopy();
    const project = copy.projects.items.find((p) => p.id === projectId);
    if (!project) return;

    state.activeModalProjectId = projectId;
    const modal = $('#project-modal');
    const m = copy.projects.modal;

    $('#modal-code').textContent = project.code;
    $('#modal-category').textContent = project.categoryLabel;
    $('#modal-title').textContent = project.title;
    $('#modal-request-btn').textContent = m.requestSimilar;
    $('#modal-dismiss-btn').textContent = m.close;

    $('#modal-body').innerHTML = `
      <!-- Wide Dossier Header Photo -->
      <div class="relative aspect-[16/7] w-full overflow-hidden border hairline-border rounded-[3px] bg-[var(--bg-obsidian)]">
        <img src="${project.image}" alt="${project.title}" class="w-full h-full object-cover contrast-105 saturate-110" />
      </div>

      <!-- 6-Metric Brand-Tinted Engineering Spec Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div class="badge-gold p-3.5">
          <p class="text-[11px] uppercase tracking-wider opacity-80 mb-1">${m.capacity}</p>
          <p class="font-metric font-bold text-sm ltr-inline">${project.capacity}</p>
        </div>
        <div class="surface-card p-3.5">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.location}</p>
          <p class="text-xs sm:text-sm font-semibold text-main">${project.location}</p>
        </div>
        <div class="badge-emerald p-3.5">
          <p class="text-[11px] uppercase tracking-wider opacity-80 mb-1">${m.annualYield}</p>
          <p class="text-xs sm:text-sm font-semibold ltr-inline">${project.annualYield}</p>
        </div>
        <div class="surface-card p-3.5 sm:col-span-2 lg:col-span-1">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.savings}</p>
          <p class="text-xs sm:text-sm font-semibold text-brand-emerald">${project.savings}</p>
        </div>
        <div class="surface-card p-3.5 sm:col-span-2 lg:col-span-2">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.modules}</p>
          <p class="text-xs sm:text-sm text-main">${project.modules}</p>
        </div>
        <div class="surface-card p-3.5 sm:col-span-2 lg:col-span-3">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.inverter}</p>
          <p class="text-xs sm:text-sm text-main">${project.inverter}</p>
        </div>
      </div>

      <!-- Challenge (Gold Border) & Executed Solution (Emerald Border) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="surface-card p-4 sm:p-5 border-s-2 border-[var(--brand-gold)]">
          <h4 class="text-xs font-bold uppercase tracking-wider text-brand-gold mb-2">${m.challenge}</h4>
          <p class="text-xs sm:text-sm text-sub leading-relaxed">${project.challenge}</p>
        </div>
        <div class="surface-card p-4 sm:p-5 border-s-2 border-[var(--brand-emerald)]">
          <h4 class="text-xs font-bold uppercase tracking-wider text-brand-emerald mb-2">${m.solution}</h4>
          <p class="text-xs sm:text-sm text-sub leading-relaxed">${project.solution}</p>
        </div>
      </div>
    `;

    $('#modal-request-btn').onclick = () => {
      state.prefillSource = { type: 'project', projectId: project.id };
      closeProjectModal();
      syncPrefilledContactNotes(true);
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    };

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeProjectModal() {
    state.activeModalProjectId = null;
    const modal = $('#project-modal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // --------------------------------------------------------------------------
  // 8. INTERACTIVE SOLAR QUICK ESTIMATOR + ANIMATED ENERGY-FLOW SLD
  // --------------------------------------------------------------------------
  function renderEstimatorUI() {
    const copy = currentCopy();
    const isOnGrid = state.estimator.mode === 'on-grid';

    const btnOnGrid = $('#est-mode-ongrid');
    const btnPumping = $('#est-mode-pumping');
    const inputLabel = $('#est-input-label');
    const unitLabel = $('#est-unit-label');
    const slider = $('#est-range-slider');
    const numInput = $('#est-number-input');

    btnOnGrid.textContent = copy.estimator.modeOnGrid;
    btnPumping.textContent = copy.estimator.modePumping;
    btnOnGrid.classList.toggle('active', isOnGrid);
    btnPumping.classList.toggle('active', !isOnGrid);

    if (isOnGrid) {
      inputLabel.textContent = copy.estimator.inputLabelOnGrid;
      unitLabel.textContent = 'kW';
      slider.min = 5;
      slider.max = 250;
      numInput.min = 5;
      numInput.max = 250;
      $('#est-min-label').textContent = '5 kW';
      $('#est-mid-label').textContent = '125 kW';
      $('#est-max-label').textContent = '250 kW';
    } else {
      inputLabel.textContent = copy.estimator.inputLabelPumping;
      unitLabel.textContent = 'HP';
      slider.min = 5;
      slider.max = 120;
      numInput.min = 5;
      numInput.max = 120;
      $('#est-min-label').textContent = '5 HP';
      $('#est-mid-label').textContent = '60 HP';
      $('#est-max-label').textContent = '120 HP';
    }

    const minVal = Number(slider.min);
    const maxVal = Number(slider.max);
    state.estimator.value = Math.max(minVal, Math.min(maxVal, state.estimator.value));
    slider.value = state.estimator.value;
    numInput.value = state.estimator.value;

    calculateEstimator();
  }

  function renderEstimatorSVG(params) {
    const container = $('#est-svg-container');
    if (!container) return;

    const { pvLine1, pvLine2, dcLine1, dcLine2, invLine1, invLine2, loadLine1, loadLine2 } = params;

    container.innerHTML = `
      <svg viewBox="0 0 640 94" class="w-full h-auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live Solar System Single-Line Flow">
        <!-- Animated BAREEQ Energy-Flow Bus Lines -->
        <line x1="138" y1="47" x2="176" y2="47" stroke="var(--svg-gold)" stroke-width="1.6" class="energy-flow-line" />
        <line x1="300" y1="47" x2="338" y2="47" stroke="var(--svg-lime)" stroke-width="1.6" class="energy-flow-line" />
        <line x1="462" y1="47" x2="500" y2="47" stroke="var(--svg-emerald)" stroke-width="1.6" class="energy-flow-line" />

        <!-- Arrows -->
        <polygon points="176,47 169,43 169,51" fill="var(--svg-gold)" />
        <polygon points="338,47 331,43 331,51" fill="var(--svg-lime)" />
        <polygon points="500,47 493,43 493,51" fill="var(--svg-emerald)" />

        <!-- Node 1: PV ARRAY (SOLAR GOLD) -->
        <rect x="4" y="10" width="134" height="74" rx="3" fill="var(--svg-node-bg)" stroke="var(--svg-gold)" stroke-width="1.25" />
        <text x="71" y="28" text-anchor="middle" fill="var(--svg-gold)" font-family="Space Grotesk, sans-serif" font-size="9" font-weight="700" letter-spacing="1.2">PV ARRAY (DC)</text>
        <text x="71" y="51" text-anchor="middle" fill="var(--text-primary)" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="700">${pvLine1}</text>
        <text x="71" y="69" text-anchor="middle" fill="var(--text-secondary)" font-family="Space Grotesk, sans-serif" font-size="10">${pvLine2}</text>

        <!-- Node 2: DC PROTECTION (ENERGY LIME) -->
        <rect x="176" y="10" width="124" height="74" rx="3" fill="var(--svg-node-bg)" stroke="var(--svg-lime)" stroke-width="1.15" />
        <text x="238" y="28" text-anchor="middle" fill="var(--svg-lime)" font-family="Space Grotesk, sans-serif" font-size="9" font-weight="700" letter-spacing="1.2">DC PROTECTION</text>
        <text x="238" y="51" text-anchor="middle" fill="var(--text-primary)" font-family="Space Grotesk, sans-serif" font-size="12" font-weight="700">${dcLine1}</text>
        <text x="238" y="69" text-anchor="middle" fill="var(--text-secondary)" font-family="Space Grotesk, sans-serif" font-size="10">${dcLine2}</text>

        <!-- Node 3: INVERTER / VFD (BAREEQ EMERALD) -->
        <rect x="338" y="10" width="124" height="74" rx="3" fill="var(--svg-node-bg)" stroke="var(--svg-emerald)" stroke-width="1.25" />
        <text x="400" y="28" text-anchor="middle" fill="var(--svg-emerald)" font-family="Space Grotesk, sans-serif" font-size="9" font-weight="700" letter-spacing="1.2">CONVERSION</text>
        <text x="400" y="51" text-anchor="middle" fill="var(--text-primary)" font-family="Space Grotesk, sans-serif" font-size="12" font-weight="700">${invLine1}</text>
        <text x="400" y="69" text-anchor="middle" fill="var(--text-secondary)" font-family="Space Grotesk, sans-serif" font-size="10">${invLine2}</text>

        <!-- Node 4: OUTPUT / LOAD (EMERALD) -->
        <rect x="500" y="10" width="136" height="74" rx="3" fill="var(--svg-node-bg)" stroke="var(--svg-emerald)" stroke-width="1.15" />
        <text x="568" y="28" text-anchor="middle" fill="var(--svg-emerald)" font-family="Space Grotesk, sans-serif" font-size="9" font-weight="700" letter-spacing="1.2">OUTPUT / LOAD</text>
        <text x="568" y="51" text-anchor="middle" fill="var(--text-primary)" font-family="Space Grotesk, sans-serif" font-size="12" font-weight="700">${loadLine1}</text>
        <text x="568" y="69" text-anchor="middle" fill="var(--text-secondary)" font-family="Space Grotesk, sans-serif" font-size="10">${loadLine2}</text>
      </svg>
    `;
  }

  function calculateEstimator() {
    const { mode, value, panelWatt } = state.estimator;
    const isAr = state.lang === 'ar';

    // Paint dynamic Gold -> Emerald slider fill track
    const slider = $('#est-range-slider');
    if (slider) {
      const min = Number(slider.min);
      const max = Number(slider.max);
      const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
      slider.style.setProperty('--slider-pct', `${pct.toFixed(1)}%`);
    }

    let targetDcKw = 0;
    let panelCount = 0;
    let actualDcKwp = 0;
    let inverterLabelAr = '';
    let inverterLabelEn = '';
    let dailyOutputAr = '';
    let dailyOutputEn = '';
    let annualImpact = '';
    let co2Saved = '';
    let noteAr = '';
    let noteEn = '';
    let strings = 1;
    let perString = 12;

    if (mode === 'on-grid') {
      targetDcKw = value * 1.05;
      panelCount = Math.max(8, Math.ceil((targetDcKw * 1000) / panelWatt));
      actualDcKwp = (panelCount * panelWatt) / 1000;
      const dailyKwh = Math.round(actualDcKwp * 5.0);
      const annualMwh = (actualDcKwp * 1650) / 1000;
      const co2Tons = (annualMwh * 0.55).toFixed(1);
      strings = Math.max(1, Math.round(panelCount / 16));
      perString = Math.round(panelCount / strings);

      inverterLabelAr = `<span class="ltr-inline">${value} kW</span> · 3 فاز On-Grid`;
      inverterLabelEn = `${value} kW (3-Phase On-Grid)`;
      dailyOutputAr = `<span class="ltr-inline">~${dailyKwh.toLocaleString('en-US')} kWh</span> / يوم`;
      dailyOutputEn = `~${dailyKwh.toLocaleString('en-US')} kWh / day`;
      annualImpact = `~${annualMwh.toFixed(1)} MWh / yr`;
      co2Saved = `~${co2Tons} t CO₂ / yr`;
      noteAr = `توزيع مقترح: <span class="ltr-inline">${strings} × ${perString}</span> لوح (<span class="ltr-inline">${panelWatt}W</span>) للعمل داخل نافذة جهد MPPT المثالية.`;
      noteEn = `Suggested array: ${strings} string(s) × ${perString} modules (${panelWatt}W) targeting optimal MPPT DC voltage window.`;

      renderEstimatorSVG({
        pvLine1: `${actualDcKwp.toFixed(2)} kWp`,
        pvLine2: `${panelCount} × ${panelWatt}W`,
        dcLine1: `${strings} String(s)`,
        dcLine2: `SPD II · 1000V`,
        invLine1: `${value} kW 3P`,
        invLine2: `On-Grid MPPT`,
        loadLine1: `~${dailyKwh} kWh/d`,
        loadLine2: `380V AC Grid`,
      });
    } else {
      const motorKw = value * 0.746;
      targetDcKw = motorKw * 1.48;
      panelCount = Math.max(12, Math.ceil((targetDcKw * 1000) / panelWatt));
      actualDcKwp = (panelCount * panelWatt) / 1000;

      const vfdSizes = [4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110, 132];
      const vfdKw = vfdSizes.find((s) => s >= motorKw * 1.08) || Math.ceil(motorKw * 1.15);
      // Approx diesel saved: ~0.26 L/kWh * motorKw * 8 hrs * 280 days
      const dieselSaved = Math.round(motorKw * 0.26 * 8 * 280);
      const co2Tons = ((dieselSaved * 2.68) / 1000).toFixed(1);
      strings = Math.max(1, Math.round(panelCount / 16));
      perString = Math.round(panelCount / strings);

      inverterLabelAr = `إنفرتر طلمبات <span class="ltr-inline">${vfdKw} kW</span> VFD`;
      inverterLabelEn = `${vfdKw} kW Solar Pumping VFD (380V)`;
      dailyOutputAr = `<span class="ltr-inline">8–9 Hrs</span> ري يومياً`;
      dailyOutputEn = `8 – 9 Hrs / Day`;
      annualImpact = isAr
        ? `~${dieselSaved.toLocaleString('en-US')} L سولار/سنة`
        : `~${dieselSaved.toLocaleString('en-US')} L Diesel/yr`;
      co2Saved = `~${co2Tons} t CO₂ / yr`;
      noteAr = `طلمبة <span class="ltr-inline">${value} HP</span> (<span class="ltr-inline">${motorKw.toFixed(1)} kW</span>): يُوصى بـ <span class="ltr-inline">${strings} × ${perString}</span> لوح لضمان استقرار جهد الـ DC.`;
      noteEn = `${value} HP Pump (${motorKw.toFixed(1)} kW): ${strings} string(s) × ${perString} modules recommended for stable 380V VFD DC bus.`;

      renderEstimatorSVG({
        pvLine1: `${actualDcKwp.toFixed(2)} kWp`,
        pvLine2: `${panelCount} × ${panelWatt}W`,
        dcLine1: `${strings} String(s)`,
        dcLine2: `Fuse · Isolator`,
        invLine1: `${vfdKw} kW VFD`,
        invLine2: `Solar Pumping`,
        loadLine1: `${value} HP Pump`,
        loadLine2: `8–9 Hrs / Day`,
      });
    }

    $('#res-pv-capacity').textContent = `${actualDcKwp.toFixed(2)} kWp`;
    $('#res-panel-count').textContent = `${panelCount} × ${panelWatt}W`;
    $('#res-inverter-class').innerHTML = isAr ? inverterLabelAr : inverterLabelEn;
    $('#res-daily-output').innerHTML = isAr ? dailyOutputAr : dailyOutputEn;
    $('#res-annual-impact').textContent = annualImpact;
    $('#res-co2-saved').textContent = co2Saved;
    $('#res-engineering-note').innerHTML = isAr ? noteAr : noteEn;

    const cleanInvAr = inverterLabelAr.replace(/<[^>]+>/g, '');
    state.estimator.lastSummaryAr =
      `طلب عرض سعر رسمي بناءً على الحاسبة الهندسية:\n` +
      `• نوع النظام: ${mode === 'on-grid' ? 'محطة On-Grid' : 'محطة ري زراعي'}\n` +
      `• القدرة المطلوبة: ${value} ${mode === 'on-grid' ? 'kW' : 'HP'}\n` +
      `• قدرة الألواح المقدرة: ${actualDcKwp.toFixed(2)} kWp (${panelCount} لوح × ${panelWatt}W)\n` +
      `• الإنفرتر المقترح: ${cleanInvAr}`;

    state.estimator.lastSummaryEn =
      `Requesting an official quotation based on this Solar Estimator spec:\n` +
      `• System Type: ${mode === 'on-grid' ? 'On-Grid PV Station' : 'Agricultural Solar Pumping'}\n` +
      `• Target Capacity: ${value} ${mode === 'on-grid' ? 'kW' : 'HP'}\n` +
      `• Estimated PV Array: ${actualDcKwp.toFixed(2)} kWp (${panelCount} × ${panelWatt}W)\n` +
      `• Recommended Inverter: ${inverterLabelEn}`;

    const waText = isAr
      ? `السلام عليكم م. إياد القعقاعي،\n${state.estimator.lastSummaryAr}`
      : `Hello Eng. Eyad Al-Qa'qa'i,\n${state.estimator.lastSummaryEn}`;

    const waBtn = $('#est-wa-btn');
    if (waBtn) {
      waBtn.href = `https://wa.me/${DATA.profile.primaryWhatsApp}?text=${encodeURIComponent(waText)}`;
    }
  }

  function syncPrefilledContactNotes(force = false) {
    if (!state.prefillSource) return;
    const capField = $('#rfq-capacity');
    const typeSelect = $('#rfq-type');
    if (!capField) return;

    if (state.prefillSource === 'estimator') {
      if (typeSelect) {
        typeSelect.selectedIndex = state.estimator.mode === 'on-grid' ? 0 : 1;
      }
      capField.value =
        state.lang === 'ar'
          ? state.estimator.lastSummaryAr
          : state.estimator.lastSummaryEn;
    } else if (typeof state.prefillSource === 'object' && state.prefillSource.type === 'project') {
      const proj = currentCopy().projects.items.find((p) => p.id === state.prefillSource.projectId);
      if (proj) {
        if (typeSelect) {
          typeSelect.selectedIndex = proj.category === 'on-grid' ? 0 : proj.category === 'pumping' ? 1 : 2;
        }
        capField.value =
          state.lang === 'ar'
            ? `أرغب في عرض سعر لمحطة مماثلة لـ:\n• المشروع: ${proj.title}\n• القدرة: ${proj.capacity}\n• الألواح: ${proj.modules}\n• الإنفرتر: ${proj.inverter}`
            : `Requesting quotation for a system similar to:\n• Reference: ${proj.title}\n• Capacity: ${proj.capacity}\n• Modules: ${proj.modules}\n• Inverter: ${proj.inverter}`;
      }
    } else if (force) {
      capField.value = '';
    }
  }

  // --------------------------------------------------------------------------
  // 9. PROCESS TIMELINE (01 — 05 BAREEQ SPECTRUM PROGRESSION)
  // --------------------------------------------------------------------------
  function renderProcess() {
    const copy = currentCopy();
    const container = $('#process-steps');
    if (!container) return;

    container.innerHTML = copy.process.steps
      .map((step, idx) => {
        const badgeClass = idx < 2 ? 'badge-gold' : 'badge-emerald';
        const dotColor =
          idx < 2 ? 'var(--brand-gold)' : idx === 2 ? 'var(--brand-lime)' : 'var(--brand-emerald)';
        return `
        <div class="studio-card p-5 flex flex-col justify-between gap-4">
          <div class="flex items-center justify-between border-b hairline-border pb-3">
            <span class="w-8 h-8 ${badgeClass} flex items-center justify-center font-metric font-bold text-xs">${step.num}</span>
            <span class="w-2 h-2 rounded-full" style="background-color: ${dotColor};"></span>
          </div>
          <div class="space-y-2 flex-1">
            <h3 class="font-display font-bold text-sm sm:text-base text-main leading-snug">${step.title}</h3>
            <p class="text-xs sm:text-sm text-sub leading-relaxed">${step.desc}</p>
          </div>
        </div>`;
      })
      .join('');
  }

  // --------------------------------------------------------------------------
  // 10. CONTACT / RFQ FORM LOCALIZATION & SUBMISSION
  // --------------------------------------------------------------------------
  function renderFormLocalization() {
    const f = currentCopy().contact.form;
    const nameEl = $('#rfq-name');
    const phoneEl = $('#rfq-phone');
    const typeEl = $('#rfq-type');
    const locEl = $('#rfq-location');
    const capEl = $('#rfq-capacity');

    if (nameEl) nameEl.placeholder = f.namePlaceholder;
    if (phoneEl) phoneEl.placeholder = f.phonePlaceholder;
    if (locEl) locEl.placeholder = f.locationPlaceholder;
    if (capEl) capEl.placeholder = f.capacityPlaceholder;

    if (typeEl) {
      const currentIdx = typeEl.selectedIndex >= 0 ? typeEl.selectedIndex : 0;
      typeEl.innerHTML = f.projectTypes
        .map((opt) => `<option value="${opt}">${opt}</option>`)
        .join('');
      typeEl.selectedIndex = Math.min(currentIdx, f.projectTypes.length - 1);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const isAr = state.lang === 'ar';
    const name = $('#rfq-name').value.trim();
    const phone = $('#rfq-phone').value.trim();
    const type = $('#rfq-type').value;
    const location = $('#rfq-location').value.trim();
    const capacity = $('#rfq-capacity').value.trim();

    const msg = isAr
      ? `السلام عليكم م. إياد القعقاعي، طلب عرض سعر جديد من الموقع:\n• الاسم: ${name}\n• رقم التواصل: ${phone}\n• نوع النظام: ${type}\n• الموقع: ${location}\n• التفاصيل والقدرة:\n${capacity}`
      : `Hello Eng. Eyad Al-Qa'qa'i, new quotation request from portfolio:\n• Name: ${name}\n• Phone: ${phone}\n• System Type: ${type}\n• Location: ${location}\n• Capacity & Notes:\n${capacity}`;

    const statusEl = $('#rfq-status');
    if (statusEl) {
      statusEl.textContent = currentCopy().contact.form.successMsg;
      statusEl.classList.remove('hidden');
    }

    const url = `https://wa.me/${DATA.profile.primaryWhatsApp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // --------------------------------------------------------------------------
  // 11. SCROLL PROGRESS, SCROLLSPY, CURSOR SPOTLIGHT & COPY BUTTONS
  // --------------------------------------------------------------------------
  function updateScrollTelemetry() {
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop;
    const maxScroll = doc.scrollHeight - doc.clientHeight;
    const progress = maxScroll > 0 ? Math.min(100, (scrollTop / maxScroll) * 100) : 0;

    const bar = $('#scroll-progress');
    if (bar) bar.style.width = `${progress}%`;

    const sections = $$('main section[id]');
    let currentId = 'home';
    const triggerOffset = 140;
    sections.forEach((sec) => {
      if (scrollTop >= sec.offsetTop - triggerOffset) {
        currentId = sec.id;
      }
    });

    $$('.nav-link').forEach((link) => {
      const target = link.getAttribute('data-section');
      link.classList.toggle('active', target === currentId);
    });

    revealVisibleNow();
  }

  function revealVisibleNow() {
    const vh = window.innerHeight || 900;
    $$('.reveal:not(.is-visible)').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.96) {
        el.classList.add('is-visible');
      }
    });
  }

  function initSpotlightTracking() {
    document.addEventListener(
      'mousemove',
      (e) => {
        const card = e.target.closest('.studio-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  function initCopyButtons() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('.copy-phone-btn');
      if (!btn) return;
      const text = btn.getAttribute('data-copy');
      if (!text) return;

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        }
        const origHtml = btn.innerHTML;
        btn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-brand-emerald" stroke-width="2"></i>`;
        refreshIcons();
        setTimeout(() => {
          btn.innerHTML = origHtml;
          refreshIcons();
        }, 1400);
      } catch (_) {
        // Ignore clipboard denial in restricted frames
      }
    });
  }

  // --------------------------------------------------------------------------
  // 12. MOBILE DRAWER & OBSERVERS
  // --------------------------------------------------------------------------
  function initMobileDrawer() {
    const openBtn = $('#mobile-menu-open');
    const closeBtn = $('#mobile-menu-close');
    const overlay = $('#mobile-drawer-overlay');
    const drawer = $('#mobile-drawer');

    const open = () => {
      overlay.classList.add('open');
      drawer.classList.add('open');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      overlay.classList.remove('open');
      drawer.classList.remove('open');
      document.body.style.overflow = '';
    };

    if (openBtn) openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (overlay) overlay.addEventListener('click', close);
    $$('.mobile-nav-link').forEach((link) => link.addEventListener('click', close));
  }

  function initObservers() {
    const revealEls = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.04 }
      );
      revealEls.forEach((el) => revealObs.observe(el));

      const kpiStrip = $('#kpi-strip');
      if (kpiStrip) {
        const kpiObs = new IntersectionObserver(
          (entries) => {
            if (entries[0].isIntersecting) {
              animateKPIs();
              kpiObs.disconnect();
            }
          },
          { threshold: 0.2 }
        );
        kpiObs.observe(kpiStrip);
      }
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      animateKPIs();
    }

    revealVisibleNow();
  }

  // --------------------------------------------------------------------------
  // 13. EVENT BINDINGS & BOOTSTRAP
  // --------------------------------------------------------------------------
  function bindEvents() {
    const themeBtn = $('#theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      });
    }

    const langBtn = $('#lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        applyLanguage(state.lang === 'ar' ? 'en' : 'ar');
      });
    }

    $('#est-mode-ongrid').addEventListener('click', () => {
      state.estimator.mode = 'on-grid';
      state.estimator.value = 20;
      renderEstimatorUI();
    });

    $('#est-mode-pumping').addEventListener('click', () => {
      state.estimator.mode = 'pumping';
      state.estimator.value = 20;
      renderEstimatorUI();
    });

    const slider = $('#est-range-slider');
    const numInput = $('#est-number-input');

    slider.addEventListener('input', (e) => {
      state.estimator.value = Number(e.target.value);
      numInput.value = state.estimator.value;
      calculateEstimator();
    });

    numInput.addEventListener('input', (e) => {
      const min = Number(slider.min);
      const max = Number(slider.max);
      let val = Number(e.target.value);
      if (!Number.isFinite(val)) return;
      val = Math.max(min, Math.min(max, val));
      state.estimator.value = val;
      slider.value = val;
      calculateEstimator();
    });

    $$('.est-watt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.estimator.panelWatt = Number(btn.getAttribute('data-watt'));
        $$('.est-watt-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        calculateEstimator();
      });
    });

    $('#est-prefill-btn').addEventListener('click', () => {
      state.prefillSource = 'estimator';
      syncPrefilledContactNotes(true);
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    });

    const capField = $('#rfq-capacity');
    if (capField) {
      capField.addEventListener('input', () => {
        state.prefillSource = null;
      });
    }

    $('#modal-close-btn').addEventListener('click', closeProjectModal);
    $('#modal-dismiss-btn').addEventListener('click', closeProjectModal);
    $('#project-modal').addEventListener('click', (e) => {
      if (e.target.id === 'project-modal') closeProjectModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeModalProjectId) closeProjectModal();
    });

    $('#rfq-form').addEventListener('submit', handleFormSubmit);
    window.addEventListener('scroll', updateScrollTelemetry, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPortrait();
    renderMarquee();
    initMobileDrawer();
    initSpotlightTracking();
    initCopyButtons();
    bindEvents();
    applyTheme(state.theme);
    applyLanguage(state.lang);
    initObservers();
    updateScrollTelemetry();
  });
})();
