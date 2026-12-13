/**
 * ============================================================================
 * EYAD AL-QA'QA'I — PORTFOLIO INTERACTIVE ENGINE (Vanilla ES6+)
 * ============================================================================
 * Features:
 * - Dual Theme Engine (Dark / Light) with localStorage persistence
 * - Full Bilingual Engine (Arabic RTL / English LTR) with localStorage
 * - Animated KPI Counters (IntersectionObserver)
 * - Scroll-Reveal Observer
 * - Filterable 6-Domain Solar Skills Matrix
 * - Filterable Projects Portfolio + Architectural Detail Modal
 * - Interactive Solar Quick Estimator (On-Grid kW & Solar Pumping HP)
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
    estimator: {
      mode: 'on-grid', // 'on-grid' | 'pumping'
      value: 20,       // kW or HP
      panelWatt: 630,  // 600 | 630 | 700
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
  // 1. THEME ENGINE (DARK / LIGHT)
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

    // Document meta
    document.title = copy.meta.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', copy.meta.description);

    // Language toggle button shows target language
    const langBtnLabel = $('#lang-toggle-label');
    if (langBtnLabel) langBtnLabel.textContent = isAr ? 'EN' : 'AR';

    // Brand strings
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

    // Static data-i18n elements
    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = getNested(copy, key);
      if (typeof val === 'string') el.textContent = val;
    });

    // Contact links from central profile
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

    // Render all dynamic sections
    renderHeroBadges();
    renderKPIs();
    renderAbout();
    renderSkills();
    renderProjects();
    renderEstimatorUI();
    renderProcess();
    renderFormLocalization();

    // If modal is open, re-render in new language
    if (state.activeModalProjectId) {
      openProjectModal(state.activeModalProjectId);
    }

    refreshIcons();
  }

  // --------------------------------------------------------------------------
  // 3. PORTRAIT FALLBACK HANDLER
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
        (badge) => `
        <span class="px-3 py-1 text-xs border hairline-border surface-card text-sub font-medium">
          ${badge}
        </span>`
      )
      .join('');
  }

  // --------------------------------------------------------------------------
  // 4. IMPACT KPI STRIP & ANIMATED COUNTERS
  // --------------------------------------------------------------------------
  function renderKPIs() {
    const container = $('#kpi-strip');
    if (!container) return;

    container.innerHTML = DATA.kpis
      .map((kpi) => {
        const displayVal = state.kpiAnimated
          ? formatKpiValue(kpi.value, kpi.decimals) + kpi.suffix
          : '0' + kpi.suffix;
        return `
          <div class="p-6 sm:p-7 flex flex-col justify-between gap-2">
            <div class="font-metric font-bold text-3xl sm:text-4xl text-main ltr-inline" data-kpi-id="${kpi.id}">
              ${displayVal}
            </div>
            <div>
              <p class="text-sm font-semibold text-main">${kpi.label[state.lang]}</p>
              <p class="text-xs text-sub mt-0.5">${kpi.sub[state.lang]}</p>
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

    const duration = 1200;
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
  // 5. ABOUT SECTION
  // --------------------------------------------------------------------------
  function renderAbout() {
    const copy = currentCopy();
    const paraContainer = $('#about-paragraphs');
    const pillarContainer = $('#about-pillars');

    if (paraContainer) {
      paraContainer.innerHTML = copy.about.paragraphs
        .map((p) => `<p>${p}</p>`)
        .join('');
    }

    if (pillarContainer) {
      pillarContainer.innerHTML = copy.about.pillars
        .map(
          (item) => `
          <div class="surface-card p-5 space-y-2">
            <span class="font-metric text-xs text-dim">${item.code}</span>
            <h3 class="font-display font-bold text-base text-main">${item.title}</h3>
            <p class="text-xs sm:text-sm text-sub leading-relaxed">${item.desc}</p>
          </div>`
        )
        .join('');
    }
  }

  // --------------------------------------------------------------------------
  // 6. COMPREHENSIVE SOLAR SKILLS MATRIX (FILTERABLE TABS + BENTO GRID)
  // --------------------------------------------------------------------------
  function renderSkills() {
    const copy = currentCopy();
    const tabsEl = $('#skills-tabs');
    const gridEl = $('#skills-grid');
    if (!tabsEl || !gridEl) return;

    const tabs = [
      { id: 'all', label: copy.skills.allTab },
      ...copy.skills.domains.map((d) => ({ id: d.id, label: `${d.code}. ${d.title}` })),
    ];

    tabsEl.innerHTML = tabs
      .map(
        (t) => `
        <button
          type="button"
          role="tab"
          aria-selected="${state.activeSkillDomain === t.id}"
          data-skill-tab="${t.id}"
          class="filter-pill px-4 py-2 text-xs sm:text-sm font-medium ${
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
        ? 'grid grid-cols-1 gap-6'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

    gridEl.innerHTML = visibleDomains
      .map(
        (d) => `
        <article class="surface-card surface-card-interactive p-6 flex flex-col justify-between gap-6">
          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <div class="w-10 h-10 border hairline-border surface-canvas flex items-center justify-center">
                <i data-lucide="${d.icon}" class="w-5 h-5 text-main" stroke-width="1.5"></i>
              </div>
              <span class="font-metric text-xs text-dim">${d.code}</span>
            </div>

            <div>
              <h3 class="font-display font-bold text-lg text-main mb-2">${d.title}</h3>
              <p class="text-xs sm:text-sm text-sub leading-relaxed">${d.summary}</p>
            </div>

            <ul class="space-y-2.5 pt-2 border-t hairline-border">
              ${d.items
                .map(
                  (item) => `
                <li class="flex items-start gap-2.5 text-xs sm:text-sm text-sub leading-relaxed">
                  <span class="mt-2 w-1.5 h-1.5 bg-[var(--text-primary)] shrink-0"></span>
                  <span>${item}</span>
                </li>`
                )
                .join('')}
            </ul>
          </div>

          <div class="flex flex-wrap gap-1.5 pt-4 border-t hairline-border">
            ${d.tags.map((tag) => `<span class="tech-tag font-metric">${tag}</span>`).join('')}
          </div>
        </article>`
      )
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
  // 7. FEATURED PROJECTS SHOWCASE + ARCHITECTURAL MODAL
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
          class="surface-card surface-card-interactive p-6 flex flex-col justify-between gap-6 cursor-pointer group focus:outline-none focus:border-[var(--text-primary)]"
        >
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-metric px-2.5 py-0.5 border hairline-border text-sub">${p.code}</span>
              <span class="text-sub font-medium">${p.categoryLabel}</span>
            </div>

            <div>
              <h3 class="font-display font-bold text-xl text-main leading-snug mb-2 group-hover:underline decoration-1 underline-offset-4">
                ${p.title}
              </h3>
              <p class="text-xs sm:text-sm text-sub leading-relaxed">${p.summary}</p>
            </div>

            <div class="grid grid-cols-2 gap-3 pt-4 border-t hairline-border">
              <div>
                <p class="text-[11px] text-dim">${copy.projects.modal.capacity}</p>
                <p class="font-metric font-bold text-sm text-main ltr-inline mt-0.5">${p.capacity}</p>
              </div>
              <div>
                <p class="text-[11px] text-dim">${copy.projects.modal.annualYield}</p>
                <p class="text-xs font-semibold text-main mt-0.5">${p.annualYield}</p>
              </div>
            </div>
          </div>

          <div class="pt-4 border-t hairline-border flex items-center justify-between text-xs font-semibold text-main">
            <span>${copy.projects.viewDetails}</span>
            <i data-lucide="arrow-up-right" class="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" stroke-width="1.5"></i>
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
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.capacity}</p>
          <p class="font-metric font-bold text-base text-main ltr-inline">${project.capacity}</p>
        </div>
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.location}</p>
          <p class="text-sm font-semibold text-main">${project.location}</p>
        </div>
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.modules}</p>
          <p class="text-sm text-main">${project.modules}</p>
        </div>
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.inverter}</p>
          <p class="text-sm text-main">${project.inverter}</p>
        </div>
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.annualYield}</p>
          <p class="text-sm font-semibold text-main">${project.annualYield}</p>
        </div>
        <div class="surface-card p-4">
          <p class="text-[11px] uppercase tracking-wider text-dim mb-1">${m.savings}</p>
          <p class="text-sm font-semibold text-main">${project.savings}</p>
        </div>
      </div>

      <div class="space-y-4">
        <div class="surface-card p-5">
          <h4 class="text-xs font-bold uppercase tracking-wider text-main mb-2">${m.challenge}</h4>
          <p class="text-sm text-sub leading-relaxed">${project.challenge}</p>
        </div>
        <div class="surface-card p-5">
          <h4 class="text-xs font-bold uppercase tracking-wider text-main mb-2">${m.solution}</h4>
          <p class="text-sm text-sub leading-relaxed">${project.solution}</p>
        </div>
      </div>
    `;

    $('#modal-request-btn').onclick = () => {
      closeProjectModal();
      const capField = $('#rfq-capacity');
      if (capField) {
        capField.value =
          state.lang === 'ar'
            ? `أرغب في عرض سعر لمحطة مماثلة لـ: ${project.title} (${project.capacity})`
            : `Requesting quotation for a system similar to: ${project.title} (${project.capacity})`;
      }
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
  // 8. INTERACTIVE SOLAR QUICK ESTIMATOR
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
      $('#est-mid-label').textContent = '100 kW';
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

    // Clamp value cleanly
    const minVal = Number(slider.min);
    const maxVal = Number(slider.max);
    state.estimator.value = Math.max(minVal, Math.min(maxVal, state.estimator.value));
    slider.value = state.estimator.value;
    numInput.value = state.estimator.value;

    calculateEstimator();
  }

  function calculateEstimator() {
    const { mode, value, panelWatt } = state.estimator;
    const isAr = state.lang === 'ar';

    let targetDcKw = 0;
    let panelCount = 0;
    let actualDcKwp = 0;
    let inverterLabel = '';
    let dailyOutput = '';
    let engineeringNote = '';

    if (mode === 'on-grid') {
      // Standard 1.05 DC/AC sizing ratio
      targetDcKw = value * 1.05;
      panelCount = Math.max(8, Math.ceil((targetDcKw * 1000) / panelWatt));
      actualDcKwp = (panelCount * panelWatt) / 1000;
      const dailyKwh = Math.round(actualDcKwp * 5.0); // Effective PSH * PR
      const strings = Math.max(1, Math.round(panelCount / 16));
      const perString = Math.round(panelCount / strings);

      inverterLabel = isAr
        ? `${value} كيلو وات (3 فاز On-Grid)`
        : `${value} kW (3-Phase On-Grid)`;
      dailyOutput = isAr
        ? `~${dailyKwh.toLocaleString('en-US')} ك.و.س / يوم`
        : `~${dailyKwh.toLocaleString('en-US')} kWh / day`;
      engineeringNote = isAr
        ? `توزيع مقترح: ~${strings} سترينج × ${perString} لوح (${panelWatt}W) لتشغيل مستقر ضمن نافذة جهد MPPT المثالية.`
        : `Suggested array: ~${strings} string(s) × ${perString} modules (${panelWatt}W) targeting optimal MPPT DC voltage window.`;
    } else {
      // Agricultural Solar Pumping: 1 HP = 0.746 kW, oversizing factor ~1.48x for stable 8-9h pumping
      const motorKw = value * 0.746;
      targetDcKw = motorKw * 1.48;
      panelCount = Math.max(12, Math.ceil((targetDcKw * 1000) / panelWatt));
      actualDcKwp = (panelCount * panelWatt) / 1000;

      // Standard VFD sizing step
      const vfdSizes = [4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110, 132];
      const vfdKw = vfdSizes.find((s) => s >= motorKw * 1.08) || Math.ceil(motorKw * 1.15);
      const strings = Math.max(1, Math.round(panelCount / 16));
      const perString = Math.round(panelCount / strings);

      inverterLabel = isAr
        ? `إنفرتر طلمبات ${vfdKw} كيلو وات (380V VFD)`
        : `${vfdKw} kW Solar Pumping VFD (380V)`;
      dailyOutput = isAr
        ? '8 – 9 ساعات ري مستقرة / يومياً'
        : '8 – 9 Stable Irrigation Hours / Day';
      engineeringNote = isAr
        ? `طلمبة ${value} حصان (${motorKw.toFixed(1)} kW): يُوصى بـ ${strings} سترينج × ${perString} لوح لضمان جهد تشغيل DC مثالي للإنفرتر.`
        : `${value} HP Pump (${motorKw.toFixed(1)} kW): ~${strings} string(s) × ${perString} modules recommended for optimal 380V VFD DC bus voltage.`;
    }

    $('#res-pv-capacity').textContent = `${actualDcKwp.toFixed(2)} kWp`;
    $('#res-panel-count').textContent = isAr
      ? `${panelCount} لوح (${panelWatt}W)`
      : `${panelCount} Panels (${panelWatt}W)`;
    $('#res-inverter-class').textContent = inverterLabel;
    $('#res-daily-output').textContent = dailyOutput;
    $('#res-engineering-note').textContent = engineeringNote;

    // Build WhatsApp deep-link with full spec
    const waText = isAr
      ? `السلام عليكم م. إياد القعقاعي، أرغب في عرض سعر رسمي للمواصفات التالية من الحاسبة الهندسية:\n• نوع النظام: ${mode === 'on-grid' ? 'محطة On-Grid' : 'محطة ري زراعي'}\n• القدرة المطلوبة: ${value} ${mode === 'on-grid' ? 'كيلو وات' : 'حصان'}\n• قدرة الألواح المقدرة: ${actualDcKwp.toFixed(2)} kWp (${panelCount} لوح × ${panelWatt}W)\n• الإنفرتر المقترح: ${inverterLabel}`
      : `Hello Eng. Eyad Al-Qa'qa'i, I would like an official quotation based on this Solar Estimator spec:\n• System Type: ${mode === 'on-grid' ? 'On-Grid PV Station' : 'Agricultural Solar Pumping'}\n• Target Capacity: ${value} ${mode === 'on-grid' ? 'kW' : 'HP'}\n• Estimated PV Array: ${actualDcKwp.toFixed(2)} kWp (${panelCount} × ${panelWatt}W)\n• Recommended Inverter: ${inverterLabel}`;

    const waBtn = $('#est-wa-btn');
    if (waBtn) {
      waBtn.href = `https://wa.me/${DATA.profile.primaryWhatsApp}?text=${encodeURIComponent(waText)}`;
    }

    // Store summary for form pre-fill
    state.estimator.lastSummary = waText;
  }

  // --------------------------------------------------------------------------
  // 9. PROCESS TIMELINE (01 — 05)
  // --------------------------------------------------------------------------
  function renderProcess() {
    const copy = currentCopy();
    const container = $('#process-steps');
    if (!container) return;

    container.innerHTML = copy.process.steps
      .map(
        (step) => `
        <div class="surface-card surface-card-interactive p-6 flex flex-col justify-between gap-4">
          <div class="flex items-center justify-between border-b hairline-border pb-3">
            <span class="font-metric font-bold text-2xl text-main">${step.num}</span>
            <span class="w-2 h-2 bg-[var(--text-primary)]"></span>
          </div>
          <div class="space-y-2 flex-1">
            <h3 class="font-display font-bold text-base text-main leading-snug">${step.title}</h3>
            <p class="text-xs sm:text-sm text-sub leading-relaxed">${step.desc}</p>
          </div>
        </div>`
      )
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
      ? `السلام عليكم م. إياد القعقاعي، طلب عرض سعر جديد من الموقع:\n• الاسم: ${name}\n• رقم التواصل: ${phone}\n• نوع النظام: ${type}\n• الموقع: ${location}\n• التفاصيل والقدرة: ${capacity}`
      : `Hello Eng. Eyad Al-Qa'qa'i, new quotation request from portfolio:\n• Name: ${name}\n• Phone: ${phone}\n• System Type: ${type}\n• Location: ${location}\n• Capacity & Notes: ${capacity}`;

    const statusEl = $('#rfq-status');
    if (statusEl) {
      statusEl.textContent = currentCopy().contact.form.successMsg;
      statusEl.classList.remove('hidden');
    }

    const url = `https://wa.me/${DATA.profile.primaryWhatsApp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // --------------------------------------------------------------------------
  // 11. MOBILE DRAWER & OBSERVERS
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
    // Scroll Reveal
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
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => revealObs.observe(el));

      // KPI Counter Trigger
      const kpiStrip = $('#kpi-strip');
      if (kpiStrip) {
        const kpiObs = new IntersectionObserver(
          (entries) => {
            if (entries[0].isIntersecting) {
              animateKPIs();
              kpiObs.disconnect();
            }
          },
          { threshold: 0.25 }
        );
        kpiObs.observe(kpiStrip);
      }
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      animateKPIs();
    }
  }

  // --------------------------------------------------------------------------
  // 12. EVENT BINDINGS & BOOTSTRAP
  // --------------------------------------------------------------------------
  function bindEvents() {
    // Theme Toggle
    const themeBtn = $('#theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      });
    }

    // Language Toggle
    const langBtn = $('#lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        applyLanguage(state.lang === 'ar' ? 'en' : 'ar');
      });
    }

    // Estimator Mode Buttons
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

    // Estimator Slider & Number Input Sync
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

    // Panel Wattage Buttons
    $$('.est-watt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.estimator.panelWatt = Number(btn.getAttribute('data-watt'));
        $$('.est-watt-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        calculateEstimator();
      });
    });

    // Estimator -> Pre-fill Contact Form
    $('#est-prefill-btn').addEventListener('click', () => {
      const typeSelect = $('#rfq-type');
      const capField = $('#rfq-capacity');
      if (typeSelect) {
        typeSelect.selectedIndex = state.estimator.mode === 'on-grid' ? 0 : 1;
      }
      if (capField && state.estimator.lastSummary) {
        capField.value = state.estimator.lastSummary;
      }
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    });

    // Modal Close Controls
    $('#modal-close-btn').addEventListener('click', closeProjectModal);
    $('#modal-dismiss-btn').addEventListener('click', closeProjectModal);
    $('#project-modal').addEventListener('click', (e) => {
      if (e.target.id === 'project-modal') closeProjectModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeModalProjectId) closeProjectModal();
    });

    // RFQ Form Submit
    $('#rfq-form').addEventListener('submit', handleFormSubmit);
  }

  // Initialize on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    initPortrait();
    initMobileDrawer();
    bindEvents();
    applyTheme(state.theme);
    applyLanguage(state.lang);
    initObservers();
  });
})();
