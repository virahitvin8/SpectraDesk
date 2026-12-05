# SpectraDesk

A free, static portal for the SHUATS **M.Sc. Remote Sensing and GIS** assignments in
**RGIS: 803 — Hyperspectral Remote Sensing** and **RGIS: 804 — Microwave Remote Sensing**.

A classmate opens the link, picks a course and an assignment, types their name, PID and
date, and downloads:

- a **PDF** with their own standardized front page followed by the original assignment pages, or
- a **Word `.docx`** with the same front page filled in, and the original body, headers and
  footers untouched.

Everything happens **in the browser**. There is no backend, no database and no account.
It can be hosted for free on GitHub Pages, Netlify or Vercel, and comfortably serves a
batch of 10–15 students.

---

## What is included

| Course | Assignment | Pages | PDF | Word |
| --- | --- | --- | --- | --- |
| RGIS 804 | SAR-Based Land Cover Classification (Gonda) | 69 | ✓ | ✓ (34 MB) |
| RGIS 804 | Sentinel-1D Flood Mapping (Manorama) | 15 | ✓ | ✓ (25 MB) |
| RGIS 803 · 1A2 | Mineral Mapping & Hydrothermal Alteration | 13 | ✓ | ✓ |
| RGIS 803 · 1A2 | Crop Trait Retrieval | 11 | ✓ | ✓ |
| RGIS 803 · 1A2 | Soil Organic Carbon | 12 | ✓ | ✓ |
| RGIS 803 · 1A2 | Methane Plume Detection | 11 | ✓ | ✓ |
| RGIS 803 · 2A2 | Imaging Modes & the Data Cube | 8 | ✓ | ✓ |
| RGIS 803 · 2A2 | Absorption Features & Physics | 9 | ✓ | ✓ |
| RGIS 803 · 2A2 | Multispectral vs. Hyperspectral | 9 | ✓ | ✓ |
| RGIS 803 · 2A2 | Sensor Selection for Clay Alteration | 9 | ✓ | ✓ |

Every cover contains the university logo and name, title, study area, Centre for
Geospatial Technologies, M.Sc. line, course code and title, date, and the
**Submitted by / Submitted to** block. The course code and title fill themselves from the
course the visitor selects.

Every assignment page keeps its original header (assignment topic) and footer
(`RGIS: 80x — Course title` + `Page N of M`).

> The `1A1` folder mentioned in planning does not exist in `ASSIGNMENTS/`; only `1A2` and
> `2A2` were available and are included.

---

## Run it locally

```bash
cd SpectraDesk-GitHub
npm install
npm run dev          # http://localhost:5173
```

Production check:

```bash
npm run build        # type-check + static build into dist/
npm run preview      # serve the production build
```

Requires Node 20 or newer.

---

## Deploy for free

### Option A — GitHub Pages (recommended)

1. Create a new **empty** repository on GitHub, for example `spectradesk`.
2. Push this folder (the workflow is already included):

   ```bash
   cd SpectraDesk-GitHub
   git init -b main
   git add .
   git commit -m "SpectraDesk assignment portal"
   git remote add origin https://github.com/<your-user>/spectradesk.git
   git push -u origin main
   ```

3. On GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Every push to `main` builds and publishes the site. The link looks like
   `https://<your-user>.github.io/spectradesk/`.

The app uses a relative `base`, so it works from any repository name or sub-path.

### Option B — Netlify Drop (no Git required)

1. Run `npm run build`.
2. Drag the generated `dist/` folder onto <https://app.netlify.com/drop>.
3. Share the URL Netlify gives you.

### Option C — Vercel

Import the repository, keep the defaults (Vite), and deploy. No environment variables
are needed unless you enable optional Gmail delivery (`VITE_EMAIL_WEBHOOK_URL`).

---

## Free Gmail Delivery (3-Step Apps Script + GitHub Pages Setup)

SpectraDesk includes an optional, 100% free Gmail delivery integration powered by
Google Apps Script (`google-apps-script/Code.gs`) and `src/emailClient.ts` — no paid
email API or backend server required.

1. **Deploy the Google Apps Script Web App:**
   Open <https://script.google.com>, create a new project, and paste the contents of
   `google-apps-script/Code.gs`. Click **Deploy → New deployment → Web app**, set
   **Execute as** to **Me (`akshitvinay4636@gmail.com`)** and **Who has access** to
   **Anyone**, authorize Gmail access, and copy the resulting Web App URL.
2. **Add the Webhook URL to GitHub Pages (or `.env.local`):**
   - For **GitHub Pages**: in your repository go to **Settings → Secrets and variables → Actions → Variables**, create a new repository variable named `VITE_EMAIL_WEBHOOK_URL`, and paste your Web App URL.
   - For **local development**: create `.env.local` in `SpectraDesk-GitHub/` with:
     ```bash
     VITE_EMAIL_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
     ```
3. **Build & Push to GitHub Pages:**
   Push to `main` (or re-run the **Deploy SpectraDesk to GitHub Pages** workflow in
   GitHub Actions). The build workflow automatically injects `VITE_EMAIL_WEBHOOK_URL`,
   enabling one-click Gmail delivery of personalized PDF/DOCX attachments (up to Gmail's
   25 MB encoded limit).

---

## How personalization works

1. `scripts/prepare_web_bundle.py` copies each standardized DOCX into
   `public/docs/` and replaces the owner's name, PID and cover date with tokens
   (`{{STUDENT_NAME}}`, `{{PID_NUMBER}}`, `{{ASSIGNMENT_DATE}}`). It also tokenizes the
   same identity inside each document's own metadata table.
2. In the browser, `src/pdfGenerator.ts` draws a new cover with `pdf-lib`, then copies
   every page after the original cover from `public/assignments/*.pdf`.
3. `src/docxGenerator.ts` patches `word/document.xml` inside the `.docx` with `JSZip`
   and returns the updated file. Headers, footers and body are left byte-for-byte intact.

The owner's own copies in `ASSIGNMENTS/` are never modified. The public PDFs still have the
owner's cover on **page 1**, which the site always discards; their body pages contain no
personal identity.

### Add or replace an assignment

1. Put the standardized DOCX in `ASSIGNMENTS/` and add an entry to `DOCS_META` in
   `../scripts/standardize_assignments.py` (it builds the cover, header and footer).
2. Convert the DOCX to PDF (LibreOffice: `soffice --headless --convert-to pdf file.docx`)
   and place it in `public/assignments/`.
3. Run:
   ```bash
   python3 ../scripts/prepare_web_bundle.py   # tokenized Word masters
   python3 ../scripts/build_pdf_masters.py   # only for the three files listed in that script
   ```

   These helper scripts live in the parent project next to `ASSIGNMENTS/`; they are not
   needed to run or deploy the website and are therefore not part of this repository.
4. Add the new entry (title, study area, PDF path, DOCX path) to `src/catalog.ts`.
5. `npm run build` and push.

`scripts/build_pdf_masters.py` regenerates the three PDFs whose page 2 repeated the
owner's identity; remove that dialog if you replace those files yourself.

---

## Privacy

- No student detail is uploaded, logged or stored. The form state lives only in the tab.
- The generated file is created on the visitor's machine.
- The site is static, so there is no server-side copy of the documents or the details.
- Student names appear only in the downloaded file the visitor requested.

---

## Limitations

- **Gmail attachment size cap (25 MB encoded):** When optional Gmail delivery is enabled
  via `VITE_EMAIL_WEBHOOK_URL`, attachments larger than ~18 MB raw (~25 MB base64-encoded,
  such as the 25–34 MB RGIS 804 manuals) exceed Gmail's attachment limit and must be
  downloaded directly.
- PDF covers use the standard Helvetica font, so **names must use Latin characters**.
  The Word download accepts any script, including Devanagari and Telugu.
- The RGIS 804 manuals are 13–34 MB. Preparing them happens locally and can take a few
  seconds on a phone, so use Wi-Fi the first time.
- The two RGIS 804 PDFs are US Letter; the RGIS 803 files are A4. The generated cover
  matches whichever size the assignment body uses.

---

## Project layout

```
SpectraDesk-GitHub/
├── google-apps-script/
│   └── Code.gs             free GmailApp.sendEmail Web App webhook
├── public/
│   ├── assignments/        original PDFs (page 1 is skipped)
│   ├── docs/               tokenized Word masters
│   ├── shuats_logo.png     university logo used on every cover
│   └── seva-gis-logo.png, stepguide-studio-logo.svg
├── src/
│   ├── App.tsx             selection flow, form and download logic
│   ├── catalog.ts          courses, assignments and helpers
│   ├── emailClient.ts      posts generated PDF/DOCX + metadata to VITE_EMAIL_WEBHOOK_URL
│   ├── pdfGenerator.ts     personalized PDF cover + original body
│   ├── docxGenerator.ts    personalized Word file
│   ├── components/         explorer artwork, live cover preview, portals
│   └── styles.css
└── .github/workflows/deploy.yml   GitHub Pages deployment
```

---

## Credits

- **Seva GIS** — <https://github.com/virahitvin8/seva-gis> · <https://sevagis.dpdns.org>
- **StepGuide Studio** — <https://github.com/virahitvin8/StepGuide-Studio>

The explorer illustration was drawn for SpectraDesk; it is not an official Roblox asset.
University and third-party logos remain the property of their owners. Assignment content
remains the work of its authors.
