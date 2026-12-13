/**
 * ============================================================================
 * EYAD AL-QA'QA'I — ARCHITECTURAL PORTFOLIO ENGINE (v4, Vanilla ES6+)
 * ============================================================================
 * - Dual Monochrome Theme Engine (Obsidian Dark / Gallery Light)
 * - Bilingual Segmented Switcher (Arabic RTL / English LTR) + Pre-Fill Sync
 * - Staggered Scroll Reveals & Tabular KPI Counter Animation
 * - Accessible Focus-Trapped Architectural Modal
 * - Precision Solar Quick Estimator + Monochrome SLD Block Flow
 * - Validated RFQ Form + Click-to-Copy Micro-Feedback Toast
 * ============================================================================
 */

(function () {
  'use strict';

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const state = {
    theme: localStorage.getItem('eyad_theme') || 'dark',
    lang: localStorage.getItem('eyad_lang') || 'ar',
    activeSkillDomain: 'all',
    activeProjectFilter: 'all',
    activeModalProjectId: null,
    lastFocusedElement: null,
    prefillSource: null,
    estimator: {
      mode: 'on-grid',
      value: 20,
      panelWatt: 630,
      lastSummaryAr: '',
      lastSummaryEn: '',
    },
    kpiAnimated: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function getNested(obj, path) {
    return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : ''), obj);
  }

  function currentCopy() {
    return DATA[state.lang] || DATA.ar;
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // --------------------------------------------------------------------------
  // 1. THEME ENGINE (OBSIDIAN DARK / GALLERY LIGHT)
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
  // 2. BILINGUAL ENGINE (AR RTL / EN LTR)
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

    // Segmented language buttons state
    $$('[data-set-lang]').forEach((btn) => {
      const target = btn.getAttribute('data-set-lang');
      const active = target === state.lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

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
    clearFormErrors();

    if (state.activeModalProjectId) {
      openProjectModal(state.activeModalProjectId);
    }

    refreshIcons();
    revealVisibleNow();
  }

  // --------------------------------------------------------------------------
  // 3. PORTRAIT & BADGES
  // --------------------------------------------------------------------------
  function initPortrait() {
    const img = $('#hero-portrait-img');
    const fallback = $('#hero-portrait-fallback');
    if (!img || !fallback) return;

    img.src = DATA.profile.imagePath;
    img.addEventListener('error', () => {
      img.classList.add('is-hidden');
      fallback.classList.remove('is-hidden');
    });
    img.addEventListener('load', () => {
      img.classList.remove('is-hidden');
      fallback.classList.add('is-hidden');
    });
  }

  function renderHeroBadges() {
    const container = $('#hero-badges');
    if (!container) return;
    container.innerHTML = currentCopy().hero.badges
      .map((badge) => `<span class="spec-tag">${badge}</span>`)
      .join('');
  }

  // --------------------------------------------------------------------------
  // 4. TELEMETRY KPI STRIP & ANIMATED TABULAR COUNTERS
  // --------------------------------------------------------------------------
  function renderKPIs() {
    const container = $('#kpi-strip');
    if (!container) return;

    container.innerHTML = DATA.kpis
      .map((kpi) => {
        const val = state.kpiAnimated
          ? formatKpiValue(kpi.value, kpi.decimals) + kpi.suffix
          : '0' + kpi.suffix;
        return `
          <div class="kpi-cell">
            <div class="mono kpi-value ltr-inline" data-kpi-id="${kpi.id}">${val}</div>
            <div>
              <p class="kpi-label">${kpi.label[state.lang]}</p>
              <p class="kpi-sub">${kpi.sub[state.lang]}</p>
            </div>
          </div>`;
      })
      .join('');
  }

  function formatKpiValue(val, decimals) {
    return decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-US');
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
        el.textContent = formatKpiValue(kpi.value * eased, kpi.decimals) + kpi.suffix;
      });

      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // --------------------------------------------------------------------------
  // 5. ABOUT SECTION
  // --------------------------------------------------------------------------
  function renderAbout() {
    const copy = currentCopy();
    const paraEl = $('#about-paragraphs');
    const pillarsEl = $('#about-pillars');

    if (paraEl) {
      paraEl.innerHTML = copy.about.paragraphs.map((p) => `<p>${p}</p>`).join('');
    }

    if (pillarsEl) {
      pillarsEl.innerHTML = copy.about.pillars
        .map(
          (item) => `
          <div class="bento-card">
            <span class="mono eyebrow">${item.code}</span>
            <h3>${item.title}</h3>
            <p class="text-sub" style="font-size:0.875rem;">${item.desc}</p>
          </div>`
        )
        .join('');
    }
  }

  // --------------------------------------------------------------------------
  // 6. SKILLS MATRIX (FILTERABLE ARCHITECTURAL BENTO GRID)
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
        label: `<span class="mono" style="opacity:0.6;">${d.code}</span> ${d.shortTitle}`,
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
          class="seg-btn ${state.activeSkillDomain === t.id ? 'is-active' : ''}"
        >
          ${t.label}
        </button>`
      )
      .join('');

    const visible =
      state.activeSkillDomain === 'all'
        ? copy.skills.domains
        : copy.skills.domains.filter((d) => d.id === state.activeSkillDomain);

    gridEl.className = `bento-frame skills-bento ${visible.length === 1 ? 'is-single' : ''}`;

    gridEl.innerHTML = visible
      .map(
        (d, idx) => `
        <article class="bento-card reveal" style="--stagger:${(idx % 6) * 60}ms;">
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="card-top-meta">
              <div class="card-icon-box">
                <i data-lucide="${d.icon}" width="18" height="18" stroke-width="1.5"></i>
              </div>
              <span class="mono eyebrow">${d.code}</span>
            </div>

            <div>
              <h3 style="margin-bottom:6px;">${d.title}</h3>
              <p class="text-sub" style="font-size:0.875rem;">${d.summary}</p>
            </div>

            <ul class="skill-list">
              ${d.items
                .map(
                  (item) => `
                <li>
                  <span class="skill-bullet" aria-hidden="true"></span>
                  <span>${item}</span>
                </li>`
                )
                .join('')}
            </ul>
          </div>

          <div class="tag-row">
            ${d.tags.map((tag) => `<span class="tech-tag mono ltr-inline">${tag}</span>`).join('')}
          </div>
        </article>`
      )
      .join('');

    $$('[data-skill-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSkillDomain = btn.getAttribute('data-skill-tab');
        renderSkills();
        refreshIcons();
        revealVisibleNow();
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. CASE STUDIES & ACCESSIBLE FOCUS-TRAPPED MODAL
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
          role="tab"
          aria-selected="${state.activeProjectFilter === f.id}"
          data-project-filter="${f.id}"
          class="seg-btn ${state.activeProjectFilter === f.id ? 'is-active' : ''}"
        >
          ${f.label}
        </button>`
      )
      .join('');

    const visible =
      state.activeProjectFilter === 'all'
        ? copy.projects.items
        : copy.projects.items.filter((p) => p.category === state.activeProjectFilter);

    gridEl.innerHTML = visible
      .map(
        (p, idx) => `
        <article
          data-open-project="${p.id}"
          tabindex="0"
          role="button"
          class="bento-card project-card reveal"
          style="--stagger:${(idx % 6) * 60}ms;"
        >
          <div>
            <div class="project-thumb-wrap">
              <img src="${p.image}" alt="${p.title}" class="project-thumb" loading="lazy" />
              <div class="project-thumb-overlay"></div>
              <div class="project-thumb-badges mono">
                <span class="thumb-badge">${p.code}</span>
                <span class="thumb-badge ltr-inline">${p.capacity}</span>
              </div>
            </div>

            <div class="project-body">
              <span class="eyebrow">${p.categoryLabel}</span>
              <h3>${p.title}</h3>
              <p class="text-sub" style="font-size:0.875rem;">${p.summary}</p>
            </div>
          </div>

          <div class="project-footer">
            <div class="project-metrics">
              <div>
                <p class="metric-caption">${copy.projects.modal.capacity}</p>
                <p class="mono metric-val ltr-inline">${p.capacity}</p>
              </div>
              <div>
                <p class="metric-caption">${copy.projects.modal.annualYield}</p>
                <p class="mono metric-val ltr-inline">${p.annualYield}</p>
              </div>
            </div>

            <div style="padding-top:10px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;">
              <span class="btn-ghost">${copy.projects.viewDetails}</span>
              <i data-lucide="arrow-up-right" class="dir-icon" width="16" height="16" stroke-width="1.5"></i>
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
        revealVisibleNow();
      });
    });

    $$('[data-open-project]').forEach((card) => {
      const id = card.getAttribute('data-open-project');
      card.addEventListener('click', () => openProjectModal(id, card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectModal(id, card);
        }
      });
    });
  }

  function openProjectModal(projectId, triggerEl) {
    const copy = currentCopy();
    const project = copy.projects.items.find((p) => p.id === projectId);
    if (!project) return;

    if (triggerEl) state.lastFocusedElement = triggerEl;
    state.activeModalProjectId = projectId;

    const modal = $('#project-modal');
    const m = copy.projects.modal;

    $('#modal-code').textContent = project.code;
    $('#modal-category').textContent = project.categoryLabel;
    $('#modal-title').textContent = project.title;
    $('#modal-request-btn').textContent = m.requestSimilar;
    $('#modal-dismiss-btn').textContent = m.close;

    $('#modal-body').innerHTML = `
      <div class="modal-banner">
        <img src="${project.image}" alt="${project.title}" />
      </div>

      <div class="bento-frame modal-spec-grid">
        <div class="readout-cell">
          <span class="metric-caption">${m.capacity}</span>
          <span class="mono fw-600 ltr-inline">${project.capacity}</span>
        </div>
        <div class="readout-cell">
          <span class="metric-caption">${m.location}</span>
          <span class="fw-600" style="font-size:0.9rem;">${project.location}</span>
        </div>
        <div class="readout-cell">
          <span class="metric-caption">${m.annualYield}</span>
          <span class="mono fw-600 ltr-inline">${project.annualYield}</span>
        </div>
        <div class="readout-cell">
          <span class="metric-caption">${m.savings}</span>
          <span class="fw-600" style="font-size:0.9rem;">${project.savings}</span>
        </div>
        <div class="readout-cell">
          <span class="metric-caption">${m.modules}</span>
          <span style="font-size:0.875rem;">${project.modules}</span>
        </div>
        <div class="readout-cell">
          <span class="metric-caption">${m.inverter}</span>
          <span style="font-size:0.875rem;">${project.inverter}</span>
        </div>
      </div>

      <div class="bento-frame modal-spec-grid">
        <div class="readout-cell">
          <span class="eyebrow">${m.challenge}</span>
          <p class="text-sub" style="font-size:0.875rem;">${project.challenge}</p>
        </div>
        <div class="readout-cell">
          <span class="eyebrow">${m.solution}</span>
          <p class="text-sub" style="font-size:0.875rem;">${project.solution}</p>
        </div>
      </div>
    `;

    $('#modal-request-btn').onclick = () => {
      state.prefillSource = { type: 'project', projectId: project.id };
      closeProjectModal();
      syncPrefilledContactNotes();
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    };

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Focus close button for accessible keyboard navigation
    const closeBtn = $('#modal-close-btn');
    if (closeBtn) closeBtn.focus();
  }

  function closeProjectModal() {
    state.activeModalProjectId = null;
    const modal = $('#project-modal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
      state.lastFocusedElement = null;
    }
  }

  function handleModalFocusTrap(e) {
    if (!state.activeModalProjectId) return;
    if (e.key === 'Escape') {
      closeProjectModal();
      return;
    }
    if (e.key !== 'Tab') return;

    const modal = $('#project-modal');
    const focusables = Array.from(
      modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((el) => !el.disabled);
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  // --------------------------------------------------------------------------
  // 8. PRECISION SOLAR QUICK ESTIMATOR + MONOCHROME SLD DIAGRAM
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
    btnOnGrid.classList.toggle('is-active', isOnGrid);
    btnPumping.classList.toggle('is-active', !isOnGrid);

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
      <svg viewBox="0 0 640 88" style="width:100%;height:auto;" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Single-Line Diagram">
        <line x1="138" y1="44" x2="176" y2="44" stroke="var(--text-primary)" stroke-width="1.1" />
        <line x1="300" y1="44" x2="338" y2="44" stroke="var(--text-primary)" stroke-width="1.1" />
        <line x1="462" y1="44" x2="500" y2="44" stroke="var(--text-primary)" stroke-width="1.1" />
        <polygon points="176,44 170,40.5 170,47.5" fill="var(--text-primary)" />
        <polygon points="338,44 332,40.5 332,47.5" fill="var(--text-primary)" />
        <polygon points="500,44 494,40.5 494,47.5" fill="var(--text-primary)" />

        <rect x="4" y="8" width="134" height="72" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1" />
        <text x="71" y="26" text-anchor="middle" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">PV ARRAY</text>
        <text x="71" y="48" text-anchor="middle" fill="var(--text-primary)" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${pvLine1}</text>
        <text x="71" y="65" text-anchor="middle" fill="var(--text-secondary)" font-family="JetBrains Mono, monospace" font-size="9.5">${pvLine2}</text>

        <rect x="176" y="8" width="124" height="72" fill="var(--bg-surface)" stroke="var(--border-subtle)" stroke-width="1" />
        <text x="238" y="26" text-anchor="middle" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">DC PROTECT</text>
        <text x="238" y="48" text-anchor="middle" fill="var(--text-primary)" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">${dcLine1}</text>
        <text x="238" y="65" text-anchor="middle" fill="var(--text-secondary)" font-family="JetBrains Mono, monospace" font-size="9.5">${dcLine2}</text>

        <rect x="338" y="8" width="124" height="72" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="1" />
        <text x="400" y="26" text-anchor="middle" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">CONVERSION</text>
        <text x="400" y="48" text-anchor="middle" fill="var(--text-primary)" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">${invLine1}</text>
        <text x="400" y="65" text-anchor="middle" fill="var(--text-secondary)" font-family="JetBrains Mono, monospace" font-size="9.5">${invLine2}</text>

        <rect x="500" y="8" width="136" height="72" fill="var(--bg-surface)" stroke="var(--border-subtle)" stroke-width="1" />
        <text x="568" y="26" text-anchor="middle" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5" letter-spacing="1">OUTPUT</text>
        <text x="568" y="48" text-anchor="middle" fill="var(--text-primary)" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">${loadLine1}</text>
        <text x="568" y="65" text-anchor="middle" fill="var(--text-secondary)" font-family="JetBrains Mono, monospace" font-size="9.5">${loadLine2}</text>
      </svg>
    `;
  }

  function calculateEstimator() {
    const { mode, value, panelWatt } = state.estimator;
    const isAr = state.lang === 'ar';

    let targetDcKw = 0;
    let panelCount = 0;
    let actualDcKwp = 0;
    let inverterLabelAr = '';
    let inverterLabelEn = '';
    let dailyOutputAr = '';
    let dailyOutputEn = '';
    let noteAr = '';
    let noteEn = '';
    let strings = 1;
    let perString = 12;

    if (mode === 'on-grid') {
      targetDcKw = value * 1.05;
      panelCount = Math.max(8, Math.ceil((targetDcKw * 1000) / panelWatt));
      actualDcKwp = (panelCount * panelWatt) / 1000;
      const dailyKwh = Math.round(actualDcKwp * 5.0);
      strings = Math.max(1, Math.round(panelCount / 16));
      perString = Math.round(panelCount / strings);

      inverterLabelAr = `<span class="ltr-inline">${value} kW</span> · 3 فاز On-Grid`;
      inverterLabelEn = `${value} kW (3-Phase On-Grid)`;
      dailyOutputAr = `<span class="ltr-inline">~${dailyKwh.toLocaleString('en-US')} kWh</span> / يوم`;
      dailyOutputEn = `~${dailyKwh.toLocaleString('en-US')} kWh / day`;
      noteAr = `توزيع مقترح: <span class="ltr-inline">${strings} × ${perString}</span> لوح (<span class="ltr-inline">${panelWatt}W</span>) ضمن نافذة جهد MPPT المثالية.`;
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
      strings = Math.max(1, Math.round(panelCount / 16));
      perString = Math.round(panelCount / strings);

      inverterLabelAr = `إنفرتر طلمبات <span class="ltr-inline">${vfdKw} kW</span> VFD`;
      inverterLabelEn = `${vfdKw} kW Solar Pumping VFD (380V)`;
      dailyOutputAr = `<span class="ltr-inline">8–9 Hrs</span> ري يومياً`;
      dailyOutputEn = `8 – 9 Hrs / Day`;
      noteAr = `طلمبة <span class="ltr-inline">${value} HP</span> (<span class="ltr-inline">${motorKw.toFixed(1)} kW</span>): يُوصى بـ <span class="ltr-inline">${strings} × ${perString}</span> لوح لضمان استقرار جهد DC.`;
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
    $('#res-engineering-note').innerHTML = isAr ? noteAr : noteEn;

    const cleanInvAr = inverterLabelAr.replace(/<[^>]+>/g, '');
    state.estimator.lastSummaryAr =
      `طلب عرض سعر رسمي من الحاسبة الهندسية:\n` +
      `• نوع النظام: ${mode === 'on-grid' ? 'محطة On-Grid' : 'محطة ري زراعي'}\n` +
      `• القدرة المطلوبة: ${value} ${mode === 'on-grid' ? 'kW' : 'HP'}\n` +
      `• قدرة الألواح المقدرة: ${actualDcKwp.toFixed(2)} kWp (${panelCount} لوح × ${panelWatt}W)\n` +
      `• الإنفرتر المقترح: ${cleanInvAr}`;

    state.estimator.lastSummaryEn =
      `Requesting an official quotation based on Solar Estimator spec:\n` +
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

  function syncPrefilledContactNotes() {
    if (!state.prefillSource) return;
    const capField = $('#rfq-capacity');
    const typeSelect = $('#rfq-type');
    if (!capField) return;

    if (state.prefillSource === 'estimator') {
      if (typeSelect) typeSelect.selectedIndex = state.estimator.mode === 'on-grid' ? 0 : 1;
      capField.value =
        state.lang === 'ar' ? state.estimator.lastSummaryAr : state.estimator.lastSummaryEn;
    } else if (typeof state.prefillSource === 'object' && state.prefillSource.type === 'project') {
      const proj = currentCopy().projects.items.find((p) => p.id === state.prefillSource.projectId);
      if (proj) {
        if (typeSelect) {
          typeSelect.selectedIndex = proj.category === 'on-grid' ? 0 : proj.category === 'pumping' ? 1 : 2;
        }
        capField.value =
          state.lang === 'ar'
            ? `أرغب في عرض سعر لمواصفات مماثلة لـ:\n• المشروع: ${proj.title}\n• القدرة: ${proj.capacity}\n• الألواح: ${proj.modules}\n• الإنفرتر: ${proj.inverter}`
            : `Requesting quotation for a system similar to:\n• Reference: ${proj.title}\n• Capacity: ${proj.capacity}\n• Modules: ${proj.modules}\n• Inverter: ${proj.inverter}`;
      }
    }
  }

  // --------------------------------------------------------------------------
  // 9. 5-STAGE EPC TIMELINE
  // --------------------------------------------------------------------------
  function renderProcess() {
    const container = $('#process-steps');
    if (!container) return;
    container.innerHTML = currentCopy().process.steps
      .map(
        (step, idx) => `
        <div class="bento-card reveal" style="--stagger:${idx * 60}ms;">
          <div class="card-top-meta" style="padding-bottom:12px;border-bottom:1px solid var(--border-subtle);">
            <span class="mono step-badge">${step.num}</span>
            <span style="width:6px;height:6px;background:var(--text-primary);"></span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;flex:1;">
            <h3 style="font-size:1.05rem;">${step.title}</h3>
            <p class="text-sub" style="font-size:0.875rem;">${step.desc}</p>
          </div>
        </div>`
      )
      .join('');
  }

  // --------------------------------------------------------------------------
  // 10. VALIDATED RFQ FORM & LOCALIZATION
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
      const idx = typeEl.selectedIndex >= 0 ? typeEl.selectedIndex : 0;
      typeEl.innerHTML = f.projectTypes.map((opt) => `<option value="${opt}">${opt}</option>`).join('');
      typeEl.selectedIndex = Math.min(idx, f.projectTypes.length - 1);
    }
  }

  function clearFormErrors() {
    ['name', 'phone', 'location', 'capacity'].forEach((field) => {
      const input = $(`#rfq-${field}`);
      const err = $(`#err-${field}`);
      if (input) input.classList.remove('is-invalid');
      if (err) {
        err.textContent = '';
        err.classList.remove('is-visible');
      }
    });
  }

  function setFieldError(field, msg) {
    const input = $(`#rfq-${field}`);
    const err = $(`#err-${field}`);
    if (input) input.classList.add('is-invalid');
    if (err) {
      err.textContent = msg;
      err.classList.add('is-visible');
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    const copy = currentCopy().contact.form;
    const isAr = state.lang === 'ar';

    const name = $('#rfq-name').value.trim();
    const phone = $('#rfq-phone').value.trim();
    const type = $('#rfq-type').value;
    const location = $('#rfq-location').value.trim();
    const capacity = $('#rfq-capacity').value.trim();

    let valid = true;
    if (name.length < 2) {
      setFieldError('name', copy.errors.name);
      valid = false;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      setFieldError('phone', copy.errors.phone);
      valid = false;
    }
    if (location.length < 2) {
      setFieldError('location', copy.errors.location);
      valid = false;
    }
    if (capacity.length < 3) {
      setFieldError('capacity', copy.errors.capacity);
      valid = false;
    }

    if (!valid) return;

    const msg = isAr
      ? `السلام عليكم م. إياد القعقاعي، طلب عرض سعر جديد:\n• الاسم: ${name}\n• رقم التواصل: ${phone}\n• نوع النظام: ${type}\n• الموقع: ${location}\n• التفاصيل والقدرة:\n${capacity}`
      : `Hello Eng. Eyad Al-Qa'qa'i, new quotation request:\n• Name: ${name}\n• Phone: ${phone}\n• System Type: ${type}\n• Location: ${location}\n• Capacity & Notes:\n${capacity}`;

    const statusEl = $('#rfq-status');
    if (statusEl) {
      statusEl.textContent = copy.successMsg;
      statusEl.style.display = 'block';
    }

    const url = `https://wa.me/${DATA.profile.primaryWhatsApp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // --------------------------------------------------------------------------
  // 11. COPY-TO-CLIPBOARD TOAST, SCROLLSPY & REVEAL OBSERVERS
  // --------------------------------------------------------------------------
  let toastTimer = null;
  function showToast(text) {
    const toast = $('#copy-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
  }

  function initCopyButtons() {
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('.copy-btn');
      if (!btn) return;
      const val = btn.getAttribute('data-copy');
      if (!val) return;

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(val);
        }
        showToast(`${currentCopy().contact.toastCopied}: ${val}`);
      } catch (_) {
        showToast(val);
      }
    });
  }

  function updateScrollSpy() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const sections = $$('main section[id]');
    let activeId = 'home';
    sections.forEach((sec) => {
      if (scrollTop >= sec.offsetTop - 130) activeId = sec.id;
    });
    $$('.nav-link').forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('data-section') === activeId);
    });
    revealVisibleNow();
  }

  function revealVisibleNow() {
    const vh = window.innerHeight || 900;
    $$('.reveal:not(.is-visible)').forEach((el) => {
      if (el.getBoundingClientRect().top <= vh * 0.96) {
        el.classList.add('is-visible');
      }
    });
  }

  function initObservers() {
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
      $$('.reveal').forEach((el) => revealObs.observe(el));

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
      $$('.reveal').forEach((el) => el.classList.add('is-visible'));
      animateKPIs();
    }
    revealVisibleNow();
  }

  function initMobileDrawer() {
    const openBtn = $('#mobile-menu-open');
    const closeBtn = $('#mobile-menu-close');
    const drawer = $('#mobile-drawer');

    const open = () => {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    if (openBtn) openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    $$('.mobile-nav-link').forEach((link) => link.addEventListener('click', close));
  }

  // --------------------------------------------------------------------------
  // 12. EVENT BINDINGS & BOOTSTRAP
  // --------------------------------------------------------------------------
  function bindEvents() {
    $('#theme-toggle').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    $$('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyLanguage(btn.getAttribute('data-set-lang'));
      });
    });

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
        $$('.est-watt-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        calculateEstimator();
      });
    });

    $('#est-prefill-btn').addEventListener('click', () => {
      state.prefillSource = 'estimator';
      syncPrefilledContactNotes();
      $('#contact').scrollIntoView({ behavior: 'smooth' });
    });

    $('#rfq-capacity').addEventListener('input', () => {
      state.prefillSource = null;
    });

    $('#modal-close-btn').addEventListener('click', closeProjectModal);
    $('#modal-dismiss-btn').addEventListener('click', closeProjectModal);
    $('#project-modal').addEventListener('click', (e) => {
      if (e.target.id === 'project-modal') closeProjectModal();
    });
    document.addEventListener('keydown', handleModalFocusTrap);

    $('#rfq-form').addEventListener('submit', handleFormSubmit);
    window.addEventListener('scroll', updateScrollSpy, { passive: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPortrait();
    initMobileDrawer();
    initCopyButtons();
    bindEvents();
    applyTheme(state.theme);
    applyLanguage(state.lang);
    initObservers();
    updateScrollSpy();
  });
})();
