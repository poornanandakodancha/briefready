# BriefReady

**Turn vague client emails, chat messages, and call notes into an editable, handoff-ready project brief in seconds.**

- **Live Demo:** `[Add your GitHub Pages / Vercel URL here]`
- **Screenshot:** `[Add screenshot path or image here, e.g. docs/screenshot.png]`

---

## Problem & Solution

### The Problem
Freelancers, agencies, and product teams routinely receive messy kickoff messages like *"We want a modern website to sell cakes, ready soon, maybe before the festival season, with offers etc."* Important facts are missing (budget, decision-maker, success metrics) and key scope or timeline details are too vague to estimate safely.

### The Solution
**BriefReady** runs a fast, transparent, zero-backend rule engine directly in the browser. Paste any raw client message to get:
1. A structured **9-field project brief** where every point is tagged **Confirmed**, **Unclear**, or **Missing**.
2. A live **Readiness Score** (`0–100%`) telling you whether the brief is ready to hand over or needs clarification first.
3. A **Client Questions List** that quotes the client's exact vague wording (e.g., *"You said 'soon'. What exact target date should we plan for?"*) and updates automatically as you edit fields or flip statuses.

---

## Features

- **3-Step Guided Workflow:** `1 Paste request` → `2 Review and edit brief` → `3 Send client questions`.
- **9 Essential Brief Fields:** Goal & Purpose, Target Audience, Scope & Must-Have Features, Platform & Technology, Design & Branding, Timeline, Budget, Success Measures, and Decision Makers & Contact.
- **Interactive Editing & Status Cycling:** Edit any extracted field inline and click its status chip to cycle `Confirmed → Unclear → Missing`.
- **Auto-Syncing Client Questions:** Questions appear automatically for Unclear and Missing fields, disappear when a field becomes Confirmed, and support adding or removing custom questions.
- **One-Click Exports + Clipboard Fallback:** Copy Markdown brief, copy a polite client follow-up email, or download `<project-name>.md` — with an accessible selectable fallback box if browser clipboard permissions are blocked.
- **Accessible & Responsive:** Works from `360px` mobile screens to desktop, supports automatic Light & Dark mode (`prefers-color-scheme`), keyboard-operable chips, `aria-live` announcements, and zero `innerHTML` usage to prevent XSS.
- **No Setup, No Login, No API Key:** Optional AI refine hook lives separately in [`src/ai.js`](src/ai.js) and is disabled by default.

---

## How the Analyzer Works

The core rule engine in [`src/analyzer.js`](src/analyzer.js) uses pure, DOM-free functions:

1. **Sentence Splitting:** Splits the pasted request on `.`, `!`, `?`, and line breaks (preserving decimals, emails, and tech names like `Node.js`).
2. **Keyword Matching:** For each of the 9 fields defined in [`src/fields.js`](src/fields.js), finds up to **2 matching sentences** using that field's keyword regex.
3. **Status Classification:**
   - **Missing:** No sentence matches the field's keywords.
   - **Unclear:** A sentence matches, but contains vague wording (e.g., `modern`, `simple`, `nice`, `soon`, `asap`, `maybe`, `etc`, `some`, `many`, `like the big ones`, `professional`, `easy`, `fast`, `sleek`), **or** it is the `Timeline` or `Budget` field without a concrete date or number.
   - **Confirmed:** Matches with no vague wording (and for `Timeline` / `Budget`, includes a concrete date or number).
4. **Value Trimming:** Joins the matched sentences (up to 2) and trims them to about **240 characters**.
5. **Polite Question Generation:**
   - For **Unclear** fields with vague words, quotes the exact flagged phrase (*"You said 'soon'. What exact target date should we plan for?"*).
   - For **Missing** fields (or Timeline/Budget missing concrete figures), generates a plain, polite question.
6. **Readiness Score:**
   $$\text{Score} = \frac{\text{Confirmed} + 0.5 \times \text{Unclear}}{\text{Total Fields}} \times 100$$
   - Under `40%`: **Not ready, send questions first**
   - `40%` to `74%`: **Almost there**
   - `75%` and above: **Ready to hand over**

---

## Project Structure

```text
briefready/
  index.html
  styles.css
  src/
    app.js          # UI wiring, state, safe DOM rendering
    analyzer.js     # Rule-based engine (pure functions, no DOM)
    fields.js       # 9 field definitions, vague patterns, question templates
    export.js       # Markdown brief, client email, .md file download
    ai.js           # Optional AI refine hook (disabled by default)
  tests/
    analyzer.test.js # Unit tests using Node's built-in test runner
  README.md
  LICENSE
  .gitignore
  package.json
```

---

## Run Locally & Test

No build step and no `npm install` dependencies are required (Node.js 18+ recommended for `npm start` and `npm test`).

### Run locally
Option 1 — Start the built-in static server:
```bash
npm start
```
Then open `http://localhost:3000` in your browser.

Option 2 — Open `index.html` using any static file server (such as VS Code Live Server, `npx serve .`, or `python -m http.server`) because modern browsers enforce CORS on ES module (`<script type="module">`) imports over `file://`.

### Run unit tests
```bash
npm test
```
Uses Node's built-in test runner (`node --test`).

---

## Deploy to GitHub Pages

1. Push the `briefready` repository to GitHub (see commands below, or deploy via the **Settings → Pages** panel).
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait ~1 minute for GitHub Pages to publish `https://<your-username>.github.io/briefready/`.

*(You can also deploy directly on Vercel by importing the repository with Framework Preset **Other** and no build command.)*

---

## Limitations & Roadmap

### Current Limitations
- **Keyword-based rules:** Relies on deterministic keyword and vague-phrase matching, so unusual phrasing or heavily domain-specific jargon may require manual status adjustment.
- **English only:** Keyword patterns, vague-word lists, and question templates currently support English requests only.

### Roadmap
- **Optional AI Refine:** Enable `src/ai.js` with a user-supplied endpoint or key to summarize nuanced multi-page RFPs while keeping the offline rule engine as default.
- **Multi-language Support:** Localized field keywords and client question templates.
- **Saved History:** LocalStorage brief history and side-by-side revisions.
- **Team Sharing:** Shareable read-only brief links and agency template presets.

---

## Team

- **Team:** Vihnu_priya (Poornananda Kodancha)
- **Event:** Code Astra India 2026 (Round 2)
- **License:** MIT ([LICENSE](LICENSE))
