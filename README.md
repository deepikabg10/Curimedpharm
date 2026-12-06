# CURIMEDPHARM

**Smart Medication Adherence, Expired-Capsule Safety Alarms, Remote Caretaker Monitoring, Hospital-Only Emergency History & Doorstep Delivery**

Created by **Deepika B G (B.Tech)**  
Target Users: **Old-Age People • Pregnant Women • Memory-Loss Patients**

Curimedpharm (Cure + Medical + Pharmacy) is an integrated AI-powered healthcare platform that connects patients, doctors and family members through virtual consultations, physiotherapy, doorstep medicine delivery, smart medication reminders and centralized medical records. It enables remote family monitoring while ensuring timely medication, continuity of care and safer healthcare for elderly individuals, pregnant women and memory-loss patients.
---

## Problem Statement
1. Family members working abroad struggle to monitor their elderly parents' daily health and medicine intake in India.
2. Pregnant women (especially during mood swings) and memory-loss patients frequently miss scheduled capsules or syrups.
3. Newly consulted doctors or emergency rooms lack accurate records of previous medications, leading to redundant lab tests, chemical interactions, or accidental overdosage.

## Key Features Implemented
- **Patient Portal (`Old-Age`, `Pregnant Women`, `Memory Loss`)**:
  - Offline-capable capsule & syrup dose alarms using the Web Audio API and `speechSynthesis` voice readout.
  - **Expired Capsule Buzz Alarm** that sounds an urgent hazard buzzer and blocks consumption of expired batches.
  - **Senior Text** high-visibility toggle and visual pill-color cues.
  - **Doorstep Medicine Delivery** tracker with low-stock auto-refill ordering.
- **Remote Caretaker Portal (Abroad)**:
  - Live adherence rate, pending doses, and expired-batch hazard alerts monitored from anywhere.
  - Patient Medical Reports Vault with remote report upload and refill dispatch.
- **Hospital & Emergency Portal (Hospital-Only Access)**:
  - **Verified Hospital Login Gate**: Old medical history and clinical reports stay encrypted/locked unless an authorized hospital logs in during consultation or emergency.
  - **Hospital Access Audit Log**: Every hospital unlock is logged with hospital name, registration ID, doctor, timestamp, and reason.
  - **Complete Patient Medication History Ledger**: 9-column longitudinal history (`SL NO.`, `START DATE`, `PRESCRIBED DOCTOR'S NAME`, `MEDICAL REPORT`, `HOSPITAL NAME`, `MEDICATION DOSAGE`, `REMAINING MEDICATION`, `APPOINTMENT DATE & TIME`, `END DATE`).
  - **New Prescription Safety Engine**: Real-time guard against two-chemical drug interactions, duplicate-therapy overdosage, pregnancy contraindications, allergies, and expired batches.

---

## Tech Stack
- **Frontend:** React `18.3.1`, Lucide React `0.460.0`, Vanilla CSS3
- **Build & Dev Server:** Vite `5.4.11` (`@vitejs/plugin-react`)
- **Offline & Audio:** Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.json`), `localStorage`, Web Audio API, Web Speech API

---

## Getting Started

### Prerequisites
- Node.js `v18+` and `npm`

### Run Locally
```bash

cd curimedpharm-app


npm install


npm run dev

```
Open `http://localhost:5173` in your browser.

### Build for Production
```bash

cd curimedpharm-app


npm run build


npm run preview

```
