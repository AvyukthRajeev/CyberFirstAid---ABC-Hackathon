<div align="center">

# CyberFirstAid

### **First aid for cyber incidents in India.**

*Calm, fast, privacy-first guidance when a UPI scam, phishing message, hacked account, lost phone, or digital arrest threat hits.*

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Google_Gemini-AI-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

<p>
  <a href="#-screenshots"><strong>Screenshots</strong></a> ·
  <a href="#-core-modules"><strong>Features</strong></a> ·
  <a href="#-architecture"><strong>Architecture</strong></a> ·
  <a href="#-privacy--security"><strong>Privacy</strong></a> ·
  <a href="#-api-reference"><strong>API</strong></a> ·
  <a href="#-quick-start"><strong>Quick Start</strong></a> ·
  <a href="docs/CyberFirstAid-Overview.pdf"><strong>Product PDF</strong></a>
</p>

<br />

<img src="docs/screenshots/home.png" alt="CyberFirstAid Home Screen" width="100%" />

</div>

---

## Why CyberFirstAid?

When someone loses money to a UPI scam or gets threatened by a fake "digital arrest" call, **panic is the biggest enemy**. People freeze, struggle to find their UTR number, miss the right bank fraud line, accidentally delete evidence, or fall for paid "recovery scams."

> **Official help is always `1930` and `cybercrime.gov.in`.**
> CyberFirstAid does **not** replace them—it helps victims **report faster, preserve untouched proof, and lock down their accounts** during the most critical hour.

| Highlight | What It Means |
| :--- | :--- |
| **60-Minute Guided Flow** | Turns chaos into 4 calm, focused steps: *Details → Proof → Report → Lockdown* |
| **One-Tap Emergency Calling** | Slide-to-call **`1930`** + direct fraud lines for **SBI, HDFC, ICICI, Axis, PNB & Kotak** |
| **Privacy-First AI** | Client-side PII masking before any text reaches Gemini—**zero API keys in the browser** |
| **4 Languages for India** | **English · हिन्दी (Hindi) · ಕನ್ನಡ (Kannada) · नेपाली (Nepali)** UI & multilingual AI chat |
| **Tamper-Evident Proof** | Computes a real **SHA-256 digital fingerprint** of screenshots directly on-device |

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/golden-hour.png" alt="Golden Hour 4-Step Guided Flow" />
      <br />
      <strong>Golden Hour Protocol</strong> — Guided 4-step flow, top 1930 & Top 5 Banks call bar, live time-since-payment badge, and SMS auto-fill.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/panic-mode.png" alt="Panic Mode Digital Arrest Checklist" />
      <br />
      <strong>Panic Mode</strong> — Checklists for <em>Lost Phone</em>, <em>Account Hacked</em>, and <em>Someone Is Threatening Me</em> (digital arrest / sextortion).
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/scam-xray.png" alt="Scam X-Ray AI Analysis" />
      <br />
      <strong>Scam X-Ray (AI)</strong> — Highlights exact risky quotes inline with plain-English explanations. Falls back cleanly to a labelled <em>Sample result</em>.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/blast-radius.png" alt="Blast Radius Exposure Check" />
      <br />
      <strong>Blast Radius</strong> — Translucent glass triage across <em>Money, Device, Accounts & Identity</em> to show what to lock first.
    </td>
  </tr>
</table>

---

## Core Modules

### 1. Golden Hour Protocol (`src/pages/GoldenHour.tsx`)
A calm, spacious **4-step wizard** (with an optional *Show all steps* toggle):
- **Top Emergency Bar:** One-tap **Call 1930** + verified toll-free fraud lines for **SBI, HDFC Bank, ICICI Bank, Axis, and PNB** (plus **Kotak** in the full list).
- **Live Urgency Timer + Time Since Transaction:** Shows remaining time in the first hour *and* elapsed time since payment so late victims never give up.
- **Step 1 — Details:** Paste a debit SMS to auto-fill amount, UTR, UPI ID, and bank (never invents fake timestamps or email UPI IDs).
- **Step 2 — Proof:** Upload payment screenshots and generate an on-device **SHA-256 fingerprint**.
- **Step 3 — Report:** Clean **A → B → C** flow with a ready-to-read **1930 call script**, animated **AgentGate** export cards (*Copy / .txt / Print-PDF*), complaint tracker, recovery scam warning, and collapsible extras (*Bank fraud directory, freeze email draft, full case package, family mode, action log*).
- **Step 4 — Lockdown:** Interactive checklist with high-contrast progress tracking and bold strikethrough.

### 2. Panic Mode (`src/pages/PanicMode.tsx`)
Instant step-by-step checklists for three high-stress scenarios:
- **Lost / Stolen Phone** — with tap-to-call SIM blocking numbers (**Jio, Airtel, Vi, BSNL**) & Sanchar Saathi IMEI link.
- **Account Hacked** — password reset, session sign-out, recovery check, and 2FA setup.
- **Someone Is Threatening Me** — calm, immediate steps for **digital arrest** calls & **sextortion**.

### 3. Scam X-Ray — AI Message Analyzer (`src/pages/ScamXRay.tsx`)
- Powered by **`POST /api/scan`** (Google Gemini with structured JSON schema).
- Labels results clearly as **`High`**, **`Medium`**, or **`No known red flags`** *(never claims a message is "safe")*.
- Safely highlights exact warning quotes inline even when sensitive numbers were masked to `[PHONE]`, `[OTP]`, `[CARD]`, or `[ACCOUNT]`.
- Enforces empty-input blocking, a **3,000-character limit**, loading guards, and a labelled **`Sample result`** fallback if offline.

### 4. Blast Radius (`src/pages/BlastRadius.tsx`)
- Fast 6-question exposure check (*shared OTP, UPI PIN, remote access app, phishing link, KYC docs, reused password*).
- Visualizes risk across **Money**, **Device**, **Accounts**, and **Identity** and links directly to the right recovery checklist.

### 5. Calm Support Robot (`src/components/SupportChatWidget.tsx`)
- Accessible from every page via the compact bottom-right **robot icon** button.
- Full-screen native-feeling mobile experience with `visualViewport` keyboard handling, `16px` non-zooming input, and safe-area padding.
- Powered by **`POST /api/chat`** in **English, Hindi, Kannada, and Nepali** with plain-text formatting (no raw Markdown asterisks) and offline calm guides.

---

## Architecture

```mermaid
flowchart LR
  U["User Browser (React + Vite + TS)"] -->|"Client-side PII Masking"| API["Vercel Serverless Functions"]
  U -->|"Local Only"| LS["Browser Storage & Web Crypto SHA-256"]
  API -->|"POST /api/scan"| S["api/scan.js (Rate-Limited)"]
  API -->|"POST /api/chat"| C["api/chat.js (Rate-Limited)"]
  S -->|"GEMINI_API_KEY (Server Only)"| G["Google Gemini API"]
  C -->|"GEMINI_API_KEY (Server Only)"| G
```

---

## Privacy & Security by Design

- **Zero API Keys in Client Code:** `GEMINI_API_KEY` is read strictly from `process.env.GEMINI_API_KEY` inside `api/scan.js` and `api/chat.js` on Vercel.
- **Double PII Masking:** Card numbers, bank accounts, OTPs/PINs, and Indian mobile numbers are masked both in the browser (`src/utils/maskPii.ts`) *before* leaving the device **and** again on the server (`api/scan.js`).
- **Prompt-Injection Defense:** Untrusted message text in `/api/scan` is wrapped inside randomized boundary markers and treated strictly as passive data.
- **Token-Leak & Quota Protection:**
  - Gemini is called **only** on explicit user action (*Analyze* or *Send*).
  - Chat history is trimmed to **6 turns** (`800` chars user / `400` chars model) with `maxOutputTokens: 280`.
  - Scan responses are capped with `maxOutputTokens: 350`.
  - 3-second duplicate-send guard in chat + per-IP sliding-window rate limits (`20/min` on scan, `15/min` on chat).
- **Local Evidence Hashing:** Screenshots never need to leave the device to generate a **SHA-256 proof hash** (`src/utils/hash.ts`).

---

## API Reference

### `POST /api/scan`
Analyzes a suspicious SMS, email, WhatsApp, or payment message.

**Request**
```json
{ "message": "URGENT: Your SBI KYC expires today. Share OTP immediately." }
```
**Response (`200 OK`)**
```json
{
  "risk": "high",
  "scam_type": "KYC phishing",
  "flags": [
    {
      "quote": "Share OTP immediately",
      "why": "Banks never ask you to share an OTP over message or call."
    }
  ],
  "next_action": "Do not reply or click any links. Check your status only inside the official bank app."
}
```
*(Errors: `400` invalid/empty/>3000 chars · `405` non-POST · `429` rate-limited · `502` upstream unavailable)*

---

### `POST /api/chat`
Calm, plain-language cyber first-aid chat assistant supporting `en`, `hi`, `kn`, and `ne`.

**Request**
```json
{
  "lang": "en",
  "messages": [
    { "role": "user", "content": "I shared my OTP by mistake, what should I do?" }
  ]
}
```
**Response (`200 OK`)**
```json
{
  "reply": "1. Check your bank or UPI app right away for any unknown payment.\n2. Call your bank to block UPI or lower your limit.\n3. If money left your account, call 1930 immediately."
}
```
*(Keeps last 6 turns · max 800 chars per user message · `429` rate-limited)*

---

## Project Structure

```text
.
├── api/                         # Vercel serverless functions (backend + AI)
│   ├── scan.js                  # POST /api/scan — Scam X-Ray + PII masking + rate limit
│   └── chat.js                  # POST /api/chat — Multilingual calm assistant + rate limit
├── docs/                        # Product documentation & assets
│   ├── CyberFirstAid-Overview.pdf
│   ├── screen-text.md
│   └── screenshots/             # Real app screenshots used in this README
├── src/
│   ├── components/              # AppShell, AgentGate, Radar, SlideCommit, SupportChatWidget, SosPanicButton
│   ├── context/                 # ThemeContext (Deep Navy + Teal), LanguageContext (EN/HI/KN/NE)
│   ├── data/                    # Verified bank & telecom helplines, panic checklists, samples
│   ├── pages/                   # Home, GoldenHour, PanicMode, ScamXRay, BlastRadius
│   ├── services/api.ts          # Frontend API layer calling /api/scan & /api/chat
│   ├── types/incident.ts        # Shared TypeScript models
│   └── utils/                   # maskPii, smsParser, reportBuilder, casePackage, hash, blastRadiusEngine
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json                  # SPA routing (excludes /api/*)
└── vite.config.ts
```

---

## Quick Start

### 1. Install & Run Frontend
```bash
git clone https://github.com/AvyukthRajeev/CyberFirstAid---ABC-Hackathon.git
cd CyberFirstAid---ABC-Hackathon
npm install
npm run dev
```

### 2. Run With Live AI APIs Locally (Optional)
Create a `.env` file in the root *(ignored by `.gitignore`)*:
```env
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: override default model
# GEMINI_MODEL=gemini-3.5-flash-lite
```
Then run with the Vercel CLI:
```bash
vercel dev
```

### 3. Production Build & Deploy on Vercel
```bash
npx tsc --noEmit
npm run build
```
Import this repo into **Vercel** (Framework Preset: **Vite**, Output Directory: `dist`), add **`GEMINI_API_KEY`** under **Project → Settings → Environment Variables**, and deploy.

---

## Official India Emergency Channels

| Channel | Details |
| :--- | :--- |
| **National Cyber Crime Helpline** | **`1930`** *(Free · 24×7)* |
| **National Cyber Crime Portal** | **[cybercrime.gov.in](https://cybercrime.gov.in/)** |
| **Lost Phone / IMEI & SIM Check** | **[sancharsaathi.gov.in](https://sancharsaathi.gov.in/)** |

---

<div align="center">

**Built for the ABC Hackathon**
*Stay calm. Move fast. Protect your proof.*

</div>
