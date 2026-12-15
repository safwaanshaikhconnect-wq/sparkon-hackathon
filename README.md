# SPARKON 2K26

Official web application and Google Sheets common registration system for **SPARKON 2K26** — Two-Day Inter-College Events & Student Innovation Expo (**December 21 & 22, 2026** at Karpagam Academy of Higher Education, Coimbatore).

Jointly organised by the **Rotaract Club of Karpagam Academy of Higher Education**, **AI Spark Club**, and the **Department of AI & Data Science**.

---

## Events Overview

- **Day 1 — Technical Events (Dec 21, 2026):**
  - **Datathon** (`1–4` members, 3 hrs build 10:15 AM–1:15 PM, SQL/Power BI Windows/Excel/Python, laptop mandatory)
  - **AI Quiz (AIQ)** (Individual `1` member only, Day 1 3:00 PM MCQ prelims + Day 2 11:00 AM Top-5 buzzer final, devices banned)
  - **Hackathon** (`2–4` members, 7 hrs build 10:15 AM–5:15 PM, 6 sealed SDG problem statements at start)
- **Day 1 — Non-Technical Events (Dec 21, 2026):**
  - **E-Sports: Free Fire MAX** (`4` players fixed, ₹50/player, Clash Squad 4v4 knockout)
  - **Video Creation** (`1–3` members, Day 1 full-event shoot, submit reel on Day 2; winning reels displayed at Prize Distribution)
  - **AI Debate** (`2` members fixed, Prop vs Opp knockout, devices banned)
- **Day 2 — Project Expo (Dec 22, 2026 | 9:00 AM – 12:00 PM, Setup 8:00–8:45 AM):**
  - `1–5` members, existing project per stall.
  - **Participation Rule:** Each participant enters **only 1 of the 7 events** (even if schedules do not overlap).
- **Food Stalls & Official Rulebook:** Food stalls open both days; Official Rulebook PDF served at `/SPARKON_2K26_Rulebook_Revised.pdf`.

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
| `NEXT_PUBLIC_PAYMENT_MODE` | `"deferred"` (default: register now, pay later via `/confirm-payment`) or `"required"` (pay inside `/register`) | No (`deferred`) |
| `NEXT_PUBLIC_PAYMENT_LINK_URL` | Temporary/final payment link opened on the Payment step & `/confirm-payment` | No |
| `NEXT_PUBLIC_REGISTRATION_CAPACITY_FALLBACK` | Fallback numeric capacity (`200`) | No |

> **Important:** Never commit `.env.local` or hardcode tokens inside source files.

---

## 2. Google Sheets, Drive Proofs & Apps Script Setup (`/apps-script/Code.gs`)

### Fee & Two-Phase Payment Flow
- Registration fee is **₹100 per person** (**₹50 per player** for **E-Sports: Free Fire MAX**), recomputed server-side in `Code.gs`.
- **Phase 1 (`PAYMENT_MODE=deferred`, default):** Participants register immediately without payment proof and receive `SPK-0001` with `Payment Status = "Awaiting Payment"`.
- **Phase 2 (when college payment link arrives):**
  1. Set `NEXT_PUBLIC_PAYMENT_MODE=required` and `NEXT_PUBLIC_PAYMENT_LINK_URL=<final-url>` in Cloudflare (and optionally `PAYMENT_REQUIRED=true` in Apps Script Script Properties) so new registrations pay directly inside `/register`.
  2. Share **`/confirm-payment`** (supports `?id=SPK-0001&email=...`) with already-registered teams so they can enter their **Transaction ID / UTR** and upload their **JPG or PNG** screenshot — `Code.gs` updates both `Registrations` and their event tab to `"Pending Verification"` and saves the screenshot in Google Drive (`SPARKON_2K26_Payment_Proofs` by default, or `PAYMENT_FOLDER_ID` if set).

### Sheet Layout (Master + Event-Wise Tabs, 32 Columns Each)
- **Master tab (`Registrations`):** Stores every registration for sequential `SPK-0001` IDs, capacity checks, and duplicate email / Transaction ID checks.
- **Event-wise tabs (auto-created in the same Google Sheet):** `Datathon`, `AI Quiz`, `Hackathon`, `E-Sports`, `Reel-Making`, `Debate`, and `Student Expo` each automatically receive a copy of their registrations with frozen headers.

Columns: `Timestamp (IST)`, `Registration ID` (`SPK-0001`), `Event Category`, `Event Name`, `Expo Project Title`, `Team Name`, `Rotaractor`, `Rotaract Club`, `College`, `Department`, `Year`, `Team Size`, `Leader Name`, `Leader Phone`, `Leader Email`, `Member 2..5 (Name, Phone, Email)`, `Amount (INR)`, `Payment Status`, `Payment Reference`, `Payment Proof`, `Notes`.

*(If your Sheet has older rows from a previous layout, clear the `Registrations` tab before switching to the new `Code.gs` so Row 1 updates to the 32-column header.)*

### Step-by-Step Setup
1. Open your Google Sheet → **Extensions → Apps Script**.
2. Replace everything in `Code.gs` with the contents of [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. Open **Project Settings → Script Properties** and ensure:
   - `SHARED_TOKEN` *(required)*: matches `NEXT_PUBLIC_REGISTRATION_TOKEN`.
   - `PAYMENT_REQUIRED` *(optional)*: `"false"` *(default, allows register-now-pay-later)* or `"true"` *(requires payment proof at registration)*.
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
