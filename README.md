# Eyad Al-Qa'qa'i — Solar Energy & PV Systems Specialist Portfolio
**إياد القعقاعي — خبير ومهندس أنظمة ومحطات الطاقة الشمسية**

An ultra-clean, Swiss/minimalist monochrome (Pure Black & White) architectural portfolio built with zero-build static **HTML5 + Tailwind CSS (CDN) + Vanilla ES6 JavaScript**, ready for immediate deployment on **GitHub Pages**.

---

## Key Features
- **Pure Monochrome Luxury Identity:** Dual **Dark Mode (Default)** & **Light Mode** engine with smooth transitions and `localStorage` persistence.
- **Full Bilingual Engine (`AR` RTL / `EN` LTR):** Instant language switch updating `dir`, `lang`, fonts (`Cairo` for Arabic, `Space Grotesk` + `Inter` for English), and 100% of interface & engineering copy.
- **Complete Solar Engineering Coverage:** 6 technical skill domains (PV Systems, PVsyst/AutoCAD Design, Tier-1 Hardware, IEC QA/QC Commissioning, O&M/SCADA, Commercial EPC).
- **Interactive Portfolio & Modals:** Filterable solar case studies with architectural specification modals.
- **Interactive Solar Quick Estimator:** Real-time preliminary sizing for **On-Grid (kW)** and **Agricultural Solar Pumping (HP)** with 1-click WhatsApp & RFQ form pre-fill.
- **Direct Lead Generation:** Integrated with Eyad Al-Qa'qa'i's direct phone & WhatsApp numbers (`01277946856` & `01108425081`).

---

## Project Structure
```text
eyad-alqaqai-portfolio/
├── index.html                   # Semantic structure & all sections
├── css/
│   └── style.css                # Monochrome theme tokens, PV grid, animations
├── js/
│   ├── data.js                  # Single source of truth (EN/AR copy, KPIs, projects)
│   └── app.js                   # Theme, RTL/LTR, filters, modals, solar estimator
├── assets/
│   └── images/
│       └── eyad-profile.jpg     # Portrait photo (800×1000px or 1:1 recommended)
└── README.md
```

---

## 1. Updating the Personal Portrait
Your portrait is already placed at:
`./assets/images/eyad-profile.jpg`

To change it later:
1. Replace `assets/images/eyad-profile.jpg` with your new photo (keep the exact filename).
2. Ideal resolution: **800×1000 px** (4:5 vertical) or **1000×1000 px** (1:1).
3. The CSS automatically applies editorial high-contrast monochrome framing (`grayscale` + contrast boost). If the file is removed, a sleek architectural `EQ` monogram fallback displays automatically.

---

## 2. Customizing Content (2-Minute Editing)
Open `js/data.js` to edit:
- **Contact details** (`profile`): phone numbers (`01277946856`, `01108425081`), email, LinkedIn, and GitHub links.
- **Impact KPIs** (`kpis`): installed MWp, completed stations, Performance Ratio %, and CO₂ offset.
- **Skills, Projects, and Process** (`en` and `ar` objects).

---

## 3. Deploying to GitHub Pages (Free & Instant)
1. Create a new public repository on GitHub (e.g., `eyad-solar-portfolio`).
2. Upload all files and folders (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to the `main` branch root.
3. In your GitHub repository, navigate to:
   **Settings → Pages → Build and deployment**
4. Under **Source**, choose **Deploy from a branch**.
5. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
6. Your live website will be published within 1–2 minutes at:
   `https://<your-username>.github.io/<repo-name>/`
