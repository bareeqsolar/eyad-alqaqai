# Eyad Al-Qa'qa'i — Solar Energy & PV Systems Specialist Portfolio
**إياد القعقاعي — خبير ومهندس أنظمة ومحطات الطاقة الشمسية**

A zero-build, Swiss editorial **Pure Monochrome (Black & White)** portfolio built with **Semantic HTML5 + Modular CSS3 (`tokens.css` & `style.css`) + Vanilla ES6+ JavaScript**, ready for instant deployment on **GitHub Pages**.

---

## Project Architecture
```text
eyad-alqaqai-portfolio/
├── index.html                   # Semantic HTML5, SEO & Open Graph
├── css/
│   ├── tokens.css               # Obsidian Dark / Gallery Light tokens, typography & 8px rhythm
│   └── style.css                # 12-col CSS Grid, logical RTL/LTR rules, tactile buttons & bento cards
├── js/
│   ├── data.js                  # Single source of truth (EN & AR copy, KPIs, skills, projects, contact)
│   └── app.js                   # Theme engine, bilingual switcher, focus-trapped modal, solar estimator
├── assets/
│   └── images/
│       ├── eyad-profile.jpg     # Portrait photo (800×1000px 4:5 recommended)
│       └── projects/            # Monochrome-framed project photography (prj-01..06.jpg)
└── README.md
```

---

## 1. Replacing the Portrait Photo
Place or overwrite your portrait image at:
`./assets/images/eyad-profile.jpg`
- Recommended aspect ratio: **4:5 vertical (`800×1000 px`)**.
- CSS automatically frames it in high-contrast monochrome (`grayscale(100%) contrast(1.06)`). If the file is missing, the built-in `EQ` SVG monogram fallback displays cleanly.

---

## 2. Customizing Content (`js/data.js`)
Open `js/data.js` to edit:
- `profile`: phone numbers (`01277946856`, `01108425081`), WhatsApp targets, email, LinkedIn, and GitHub links.
- `kpis`: installed MWp, delivered stations, Performance Ratio %, and annual CO₂ offset.
- `en` & `ar`: complete bilingual copy for Hero, About, 6-domain Solar Skills Matrix, Case Studies, Solar Estimator, 5-Stage EPC Process, and RFQ Form.

---

## 3. Deploying on GitHub Pages
1. Push all files (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to your `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose **`main`** and **`/ (root)`**, and click **Save**.
4. Your live site publishes automatically at `https://<username>.github.io/<repo-name>/`.
