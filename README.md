<div align="center">

<img src="public/spectradesk-icon.svg" alt="SpectraDesk Logo" width="110" />

<a href="https://virahitvin8.github.io/SpectraDesk/">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=700&size=38&pause=1000&color=059669&center=true&vCenter=true&width=520&height=65&lines=SpectraDesk.;3D+Remote+Sensing+Portal;Pick+Your+Paper.+Own+Your+Cover." alt="SpectraDesk 3D Header" />
</a>

### **[🚀 Open Live Website → https://virahitvin8.github.io/SpectraDesk/](https://virahitvin8.github.io/SpectraDesk/)**

[![Live Site](https://img.shields.io/badge/Live%20Portal-GitHub%20Pages-059669?style=for-the-badge&logo=githubpages&logoColor=white)](https://virahitvin8.github.io/SpectraDesk/)
[![React](https://img.shields.io/badge/React-19-0284c7?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Zero Backend](https://img.shields.io/badge/Hosting-100%25%20Free-10b981?style=for-the-badge)](https://pages.github.com/)

</div>

---

<div align="center">

[![SpectraDesk Walkthrough](public/spectradesk-demo.gif)](public/spectradesk-demo.mp4)

**[▶ Watch Full Walkthrough Video with Audio (MP4) →](public/spectradesk-demo.mp4)**

</div>

---

## ✨ Introduction

**SpectraDesk** is a lightweight, **100% free** assignment personalization and email delivery portal built for **M.Sc.** and **M.Tech.** students.  
Instead of manually editing cover pages for every practical manual or literature review, classmates open the link, pick their assignments across courses, enter their credentials (**Name**, **PID**, **Degree**, **Date**, and **Email**), and receive ready-to-submit **PDF** or **Word (.docx)** files directly in their inbox.

---

## 🏗️ System Architecture & Flowchart

```mermaid
flowchart LR
    A["🌐 Student Opens Portal<br/>(GitHub Pages)"] --> B["📚 Select Course<br/>RGIS: 803 / RGIS: 804"]
    B --> C["➕ Add Assignments<br/>Choose ↔ Selected List"]
    C --> D["🪪 Enter Credentials<br/>Degree · Name · PID · Date · Email"]
    D --> E{"📄 Choose Format"}
    E -->|PDF| F["pdf-lib Engine<br/>Times New Roman Cover + Body"]
    E -->|DOCX| G["JSZip XML Engine<br/>Personalized Word Cover + Body"]
    F --> H["📧 Google Apps Script<br/>GmailApp.sendEmail"]
    G --> H
    H --> I["📬 Student Inbox<br/>Personalized Attachment + Mission HUD"]
```

---

## 🪪 Live Credential & Email Delivery Demo

<div align="center">

[![How to Use SpectraDesk with Credentials and Email Delivery](public/spectradesk-howto.gif)](public/spectradesk-howto.mp4)

**[▶ Watch Credentials & Email Delivery Video (MP4) →](public/spectradesk-howto.mp4)**

<br />

### 📬 Generated Email Output

<img src="public/generated-email-screenshot-v2.jpg" alt="Generated SpectraDesk Email Screenshot" width="380" />

</div>

---

## 📦 What It Contains

| Course Code | Course Title | Included Assignments | Formats |
| :--- | :--- | :--- | :--- |
| **RGIS: 803** | Hyperspectral Remote Sensing (`1A2`) | Mineral Mapping, Crop Trait Retrieval, Soil Organic Carbon, Methane Plume Detection | `PDF` · `DOCX` |
| **RGIS: 803** | Hyperspectral Remote Sensing (`2A2`) | Imaging Modes & Data Cube, Absorption Features & Physics, Multispectral vs. Hyperspectral, Sensor Selection (Clay Alteration) | `PDF` · `DOCX` |
| **RGIS: 804** | Microwave Remote Sensing | SAR-Based LULC Classification (Gonda), Sentinel-1D Multi-Temporal Flood Mapping (Manorama) | `PDF` · `DOCX` |

---

## 🧭 How to Use (4-Step Guide)

| Step | Action | What Happens |
| :---: | :--- | :--- |
| **01** | **Choose Subject** | Click **RGIS: 803** or **RGIS: 804** — course code and title auto-populate. |
| **02** | **Build Your List** | Click any assignment under **Choose Assignments** to move it into **Selected Assignments** (click `×` anytime to remove it and return it to the list). |
| **03** | **Enter Details** | Select **M.Sc.** or **M.Tech.**, enter **Full Name**, **PID Number**, **Date**, **Format** (`PDF` or `DOCX`), and **Email Address**, then tick the confirmation box. |
| **04** | **Send to Email** | Click **Send PDF/DOCX to Email** — your personalized file is assembled in-browser and delivered straight to your inbox. |

---

## 🌍 Explore Related Portals

<div align="center">

| Portal | Description | Link |
| :--- | :--- | :---: |
| <img src="public/seva-gis-logo.png" width="24" align="absmiddle" alt="Seva GIS" /> **Seva GIS** | Open-source GIS portal & geospatial utilities | [GitHub →](https://github.com/virahitvin8/seva-gis) |
| <img src="public/stepguide-studio-logo.svg" width="24" align="absmiddle" alt="StepGuide Studio" /> **StepGuide Studio** | Cross-platform step-by-step practical guide recorder | [GitHub →](https://github.com/virahitvin8/StepGuide-Studio) |

</div>
