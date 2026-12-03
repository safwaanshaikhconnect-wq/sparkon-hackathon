# Sparkon Hackathon

Official web application and Google Sheets registration backend for **Sparkon** (14 December 2026 at Karpagam Academy of Higher Education, Coimbatore — Theme: UN Sustainable Development Goals).

Jointly hosted by the **Rotaract Club of Karpagam Academy of Higher Education** and **AI Spark**.

---

## 1. Local Development Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` for the landing page and `http://localhost:3000/register` for team registration.

### Environment Variables

Listed in [`.env.example`](.env.example):

| Variable | Purpose | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_REGISTRATION_SCRIPT_URL` | Deployed Google Apps Script Web App URL (ending in `/exec`) | Yes (for live `/register`) |
| `NEXT_PUBLIC_REGISTRATION_TOKEN` | Shared token matching `SHARED_TOKEN` in Apps Script Script Properties | Yes |
| `NEXT_PUBLIC_REGISTRATION_CAPACITY_FALLBACK` | Display fallback (`30`) if the live `doGet` status check cannot be reached | No (defaults to `30`) |

> **Important:** Never commit `.env.local` or hardcode tokens inside source files.

---

## 2. Google Sheets & Apps Script Setup (`/apps-script/Code.gs`)

### Step 1: Create the Google Sheet
1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet (e.g., `Sparkon 2026 Registrations`).
2. Leave it blank — the script automatically creates the `Registrations` tab, writes the 24 header columns, and freezes Row 1 on first request.

### Step 2: Paste the Script
1. In the spreadsheet menu, click **Extensions → Apps Script**.
2. Delete any boilerplate in `Code.gs`.
3. Copy the entire contents of [`apps-script/Code.gs`](apps-script/Code.gs) and paste it into `Code.gs`.
4. Save (`Ctrl+S` / `Cmd+S`).

### Step 3: Set Script Properties
1. In the Apps Script editor, open **Project Settings** (gear icon in the left sidebar).
2. Scroll to **Script Properties** → **Add script property** and configure:
   - `SHARED_TOKEN` *(required)*: Choose a random non-guessable string (e.g., `spk-2026-x9k4m2p8`). Put the **exact same value** in `NEXT_PUBLIC_REGISTRATION_TOKEN` in `.env.local` (and in your hosting provider's environment variables).
   - `CAPACITY` *(optional)*: `30` (defaults to `30` if omitted).
   - `DEADLINE_IST` *(optional)*: `2026-12-12T23:59:59+05:30` (defaults to 12 December 2026, 23:59:59 IST).
   - `SHEET_NAME` *(optional)*: `Registrations`.
   - `SPREADSHEET_ID` *(optional)*: Only needed if you created a standalone Apps Script project rather than opening **Extensions → Apps Script** from inside the Sheet.

### Step 4: Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description**: `Sparkon Registration v1`
   - **Execute as**: **Me**
   - **Who has access**: **Anyone**
4. Click **Deploy**.
5. Authorize the script when prompted (review permissions for Google Sheets and `MailApp` email sending).
6. Copy the **Web app URL** (it ends in `/exec`) and set it as `NEXT_PUBLIC_REGISTRATION_SCRIPT_URL` in `.env.local`.

---

## 3. How to Redeploy After Editing `Code.gs`

**Critical Apps Script behavior:** Saving edits in the Apps Script editor does **not** update the live `/exec` Web App URL! The `/exec` endpoint always serves the pinned deployment version.

Whenever you modify `Code.gs`:
1. Click **Deploy → Manage deployments**.
2. Click the **Edit** (pencil) icon on your active Web App deployment.
3. Under **Version**, select **New version** (do not leave the old version selected).
4. Click **Deploy**.

The Web App `/exec` URL stays the same, so you do not need to update `.env.local` unless you accidentally create a brand-new deployment instead of editing the existing one.

---

## 4. Changing Capacity or Deadline

You can update capacity or deadline in **two ways**:

1. **Instant update (no redeploy needed):**
   Open Apps Script **Project Settings → Script Properties** and update:
   - `REGISTRATION_OPEN` (set to `false` to manually close registrations immediately at any time; remove or set to `true` to reopen)
   - `CAPACITY` (e.g. `40`, or temporarily set it to the current registration count to trigger the Full state)
   - `DEADLINE_IST` (e.g. `2026-12-12T23:59:59+05:30`, or a past ISO timestamp like `2026-01-01T00:00:00+05:30` to close by deadline)
   Script Property changes take effect immediately on the next `doGet` / `doPost` call.
2. **Code default update:**
   Edit `DEFAULT_CAPACITY` or `DEFAULT_DEADLINE_IST` at the top of [`apps-script/Code.gs`](apps-script/Code.gs), then **redeploy as a New version** (Section 3).

Deadlines are explicitly computed in **`Asia/Kolkata` (IST)** inside `Code.gs`, independent of the Apps Script server's default timezone.

---

## 5. Security, CORS & Email Quota Notes

- **Shared token (`SHARED_TOKEN`):** Because `NEXT_PUBLIC_REGISTRATION_TOKEN` is exposed in client-side JavaScript, it is **not real security** — anyone inspecting network traffic or the JS bundle can read it. Treat it strictly as a lightweight speed bump against casual automated spam, alongside the hidden honeypot field and 3-second minimum dwell check.
- **CORS & `text/plain;charset=utf-8`:** Google Apps Script Web Apps do not handle `OPTIONS` CORS preflight requests. The frontend deliberately sends `POST` requests with `Content-Type: text/plain;charset=utf-8` and a JSON string body (a CORS-safelisted simple request) instead of `application/json`.
- **Concurrency & Idempotent Retries:** `doPost` uses `LockService.getScriptLock()` (`waitLock(15000)`) around the check-then-write sequence so simultaneous requests cannot exceed `CAPACITY`, create duplicate `SPK-XXXX` IDs, or bypass team/leader uniqueness checks. Each client submission attempt includes a `submissionKey` stored in the `Notes` column (`idempotency:<key>`), so retrying a timed-out or slow request returns the already-saved registration instead of failing or creating a duplicate.
- **`MailApp` Daily Quota:** Confirmation emails to the team leader are sent via `MailApp.sendEmail`, which has Google daily recipient quotas (~100/day on consumer `@gmail.com` accounts, ~1,500/day on Google Workspace). Email sending is wrapped in `try/catch` so hitting a quota or transient mail error **never** causes a valid team registration to fail.

---

## 6. Verification & Automated Test Suite

Run the automated registration verification suite (exercises form validation rules and executes `apps-script/Code.gs` inside a sandbox with sheet + lock + timezone + `MailApp` simulation):

```bash
node scripts/test-registration.mjs
```

Standard project checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```
