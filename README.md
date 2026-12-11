# SPARKON 2K26

Official web application and Google Sheets common registration system for **SPARKON 2K26** — Two-Day Inter-College Events & Student Innovation Expo (**December 21 & 22, 2026** at Karpagam Academy of Higher Education, Coimbatore).

Jointly organised by the **Rotaract Club of Karpagam Academy of Higher Education**, **AI Spark Club**, and the **Department of AI & Data Science**.

---

## Events Overview

- **Day 1 — Technical Events (Dec 21, 2026):**
  - **Datathon** (`1–4` members, 4 hrs, SQL/Power BI/Excel/Python, laptop mandatory)
  - **AI Quiz (AIQ)** (`1–2` members, 30m prelims + Top-5 buzzer final)
  - **Hackathon** (`1–4` members, 3 hrs, open problem statement, working prototype)
- **Day 1 — Non-Technical Events (Dec 21, 2026):**
  - **E-Sports** (`2` members)
  - **Video Creation — Reel-Making** (`1` member solo, 3 hrs, 30–60s animated video only)
  - **Debate Competition** (`1` member solo, AI-centred debate)
- **Day 2 — Student Innovation & Development Expo (Dec 22, 2026 | 9:00 AM – 3:00 PM):**
  - `1–4` members, single project per slot.
  - **Participation Rule:** The Day-2 Expo counts as an event alongside the 6 Day-1 competitions. Each participant chooses **only 1 of the 7 events** (either one Day-1 competition or the Day-2 Expo).
- **Food Stalls:** Available on campus both days.

---

## 1. Local Development Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` for the main site and `http://localhost:3000/register` for the common registration portal.

### Environment Variables

Listed in [`.env.example`](.env.example):

| Variable | Purpose | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_REGISTRATION_SCRIPT_URL` | Deployed Google Apps Script Web App URL (ending in `/exec`) | Yes (for live `/register`) |
| `NEXT_PUBLIC_REGISTRATION_TOKEN` | Shared token matching `SHARED_TOKEN` in Apps Script Script Properties | Yes |
| `NEXT_PUBLIC_PAYMENT_LINK_URL` | Temporary/final payment link opened on the Payment step | No (defaults to temporary placeholder) |
| `NEXT_PUBLIC_REGISTRATION_CAPACITY_FALLBACK` | Fallback numeric capacity (`200`) | No |

> **Important:** Never commit `.env.local` or hardcode tokens inside source files.

---

## 2. Google Sheets, Drive Proofs & Apps Script Setup (`/apps-script/Code.gs`)

### Fee & Payment Proof Flow
- Registration fee is **₹100 per person** (`teamSize × 100`, recomputed server-side in `Code.gs`).
- Participants enter their **Transaction ID / UTR** and upload a **JPG or PNG** payment screenshot (compressed in-browser if large).
- `Code.gs` checks for duplicate Transaction IDs, saves each screenshot to a Google Drive folder (`SPARKON_2K26_Payment_Proofs` by default, or `PAYMENT_FOLDER_ID` if set), and writes a clickable Drive link into the `Payment Proof` column.

### Sheet Layout (Master + Event-Wise Tabs, 29 Columns Each)
- **Master tab (`Registrations`):** Stores every registration for sequential `SPK-0001` IDs, capacity checks, and duplicate email / Transaction ID checks.
- **Event-wise tabs (auto-created in the same Google Sheet):** `Datathon`, `AI Quiz`, `Hackathon`, `E-Sports`, `Reel-Making`, `Debate`, and `Student Expo` each automatically receive a copy of their registrations with frozen headers.

Columns: `Timestamp (IST)`, `Registration ID` (`SPK-0001`), `Event Category`, `Event Name`, `Expo Project Title`, `Team Name`, `Rotaractor`, `Rotaract Club`, `College`, `Department`, `Year`, `Team Size`, `Leader Name`, `Leader Phone`, `Leader Email`, `Member 2 Name`, `Member 2 Phone`, `Member 2 Email`, `Member 3 Name`, `Member 3 Phone`, `Member 3 Email`, `Member 4 Name`, `Member 4 Phone`, `Member 4 Email`, `Amount (INR)`, `Payment Status` (`Pending Verification`), `Payment Reference`, `Payment Proof`, `Notes`.

*(If your Sheet has older rows from a previous layout, clear the `Registrations` tab before switching to the new `Code.gs` so Row 1 updates to the 29-column header.)*

### Step-by-Step Setup
1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace everything in `Code.gs` with the contents of [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. Open **Project Settings → Script Properties** and ensure:
   - `SHARED_TOKEN` *(required)*: matches `NEXT_PUBLIC_REGISTRATION_TOKEN`.
   - `PAYMENT_FOLDER_ID` *(optional)*: Google Drive folder ID for uploaded screenshots (auto-creates `SPARKON_2K26_Payment_Proofs` if omitted).
   - `CAPACITY` *(optional)*: defaults to `200`.
   - `DEADLINE_IST` *(optional)*: defaults to `2026-12-19T23:59:59+05:30`.
   - `REGISTRATION_OPEN` *(optional)*: set to `false` anytime to close registrations manually.
4. Click **Deploy → New deployment** (first time) with **Execute as: Me** and **Who has access: Anyone** (accept the one-time Google Drive permission prompt so screenshots can be saved), then copy the `/exec` URL into `.env.local` and your Cloudflare build variables.

---

## 3. How to Redeploy After Editing `Code.gs`

Saving edits in Apps Script does **not** update the live `/exec` Web App URL. Whenever you update `Code.gs`:
1. Click **Deploy → Manage deployments**.
2. Click **Edit** (pencil icon) on your active deployment.
3. Under **Version**, select **New version**.
4. Click **Deploy** (and approve the Drive permission prompt if this is your first deployment with payment proof uploads).

---

## 4. Manual Close, Capacity & Deadline

Update Script Properties in Apps Script **Project Settings** (takes effect immediately with no redeploy):
- `REGISTRATION_OPEN` = `false` → closes `/register` immediately (`true` reopens it).
- `CAPACITY` → max total registrations (`200` default).
- `DEADLINE_IST` → evaluated explicitly in `Asia/Kolkata` (`2026-12-19T23:59:59+05:30` default).

---

## 5. Security, CORS & Email Quota Notes

- **`SHARED_TOKEN`:** `NEXT_PUBLIC_REGISTRATION_TOKEN` ships in client JS, so it acts only as a lightweight speed bump alongside the honeypot and 3-second dwell check.
- **CORS:** `POST` uses `Content-Type: text/plain;charset=utf-8` so Google Apps Script does not reject browser preflight `OPTIONS` requests.
- **Concurrency & Retries:** `LockService.getScriptLock()` (`waitLock(15000)`) protects ID generation, capacity checks, and duplicate Day-1/Expo checks; `submissionKey` in `Notes` makes network retries idempotent.
- **`MailApp` Daily Quota:** Confirmation emails are wrapped in `try/catch` so hitting Google's daily quota (~100/day consumer Gmail, ~1,500/day Workspace) never fails a registration.

---

## 6. Verification

```bash
node scripts/test-registration.mjs
npm run lint
npx tsc --noEmit
npm run build
```
