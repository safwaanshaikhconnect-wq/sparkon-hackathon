import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const ROOT = process.cwd();

const SAMPLE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const SAMPLE_JPG_BASE64 =
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

function loadTsModule(relPath, extraMocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (extraMocks[spec]) return extraMocks[spec];
    if (spec.startsWith(".")) {
      const resolved = path.resolve(path.dirname(fullPath), `${spec}.ts`);
      if (fs.existsSync(resolved)) {
        return loadTsModule(path.relative(ROOT, resolved), extraMocks);
      }
    }
    return require(spec);
  };
  const fn = new Function(
    "exports",
    "require",
    "module",
    "__filename",
    "__dirname",
    transpiled.outputText
  );
  fn(mod.exports, localRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function createAppsScriptSandbox() {
  const code = fs.readFileSync(
    path.join(ROOT, "apps-script", "Code.gs"),
    "utf8"
  );

  const scriptProps = new Map([
    ["SHARED_TOKEN", "test-secret-token"],
    ["CAPACITY", "200"],
    ["DEADLINE_IST", "2026-12-19T23:59:59+05:30"],
  ]);

  const sheets = new Map();
  const driveFiles = [];
  let driveThrows = false;
  let mailThrows = false;
  const sentEmails = [];
  const logs = [];

  let lockBusy = false;
  let lockAcquisitions = 0;
  let maxConcurrentHolders = 0;
  let activeHolders = 0;

  const folderMock = {
    createFile: (blob) => {
      if (driveThrows) throw new Error("Drive quota error");
      const id = `file-${driveFiles.length + 1}`;
      const url = `https://drive.google.com/file/d/${id}/view`;
      driveFiles.push({
        id,
        name: blob.name,
        mimeType: blob.mimeType,
        size: blob.bytes.length,
        url,
      });
      return { getUrl: () => url };
    },
  };

  function createSheetMock() {
    const tabRows = [];
    let tabFrozen = 0;
    return {
      rows: tabRows,
      getFrozenRows: () => tabFrozen,
      getLastRow: () => tabRows.length,
      appendRow: (arr) => tabRows.push([...arr]),
      setFrozenRows: (n) => {
        tabFrozen = n;
      },
      getRange: (r, c, numRows, numCols) => ({
        getValues: () => {
          const out = [];
          for (let i = 0; i < numRows; i++) {
            const row = tabRows[r - 1 + i] || [];
            const slice = [];
            for (let j = 0; j < numCols; j++) {
              slice.push(row[c - 1 + j] ?? "");
            }
            out.push(slice);
          }
          return out;
        },
        setNumberFormat: () => {},
        setValues: (vals) => {
          for (let i = 0; i < vals.length; i++) {
            const targetIdx = r - 1 + i;
            while (tabRows.length <= targetIdx) {
              tabRows.push(new Array(32).fill(""));
            }
            for (let j = 0; j < vals[i].length; j++) {
              tabRows[targetIdx][c - 1 + j] = vals[i][j];
            }
          }
        },
      }),
    };
  }

  const ssMock = {
    getSheetByName: (name) => sheets.get(name) ?? null,
    insertSheet: (name) => {
      const s = createSheetMock();
      sheets.set(name, s);
      return s;
    },
  };

  const sandbox = {
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    JSON,
    RegExp,
    Error,
    parseInt,
    isNaN,
    isFinite,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (scriptProps.has(k) ? scriptProps.get(k) : null),
      }),
    },
    SpreadsheetApp: {
      openById: () => ssMock,
      getActiveSpreadsheet: () => ssMock,
      flush: () => {},
    },
    DriveApp: {
      getFolderById: () => folderMock,
      getFoldersByName: () => ({
        hasNext: () => true,
        next: () => folderMock,
      }),
      createFolder: () => folderMock,
    },
    Utilities: {
      base64Decode: (b64) => Buffer.from(b64, "base64"),
      newBlob: (bytes, mimeType, name) => ({ bytes, mimeType, name }),
      formatDate: (date, tz, pattern) => {
        const fmt = new Intl.DateTimeFormat("en-CA", {
          timeZone: tz,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        });
        const parts = Object.fromEntries(
          fmt.formatToParts(date).map((p) => [p.type, p.value])
        );
        const hh = parts.hour === "24" ? "00" : parts.hour;
        if (pattern.includes("+05:30")) {
          return `${parts.year}-${parts.month}-${parts.day}T${hh}:${parts.minute}:${parts.second}+05:30`;
        }
        return `${parts.year}-${parts.month}-${parts.day} ${hh}:${parts.minute}:${parts.second} IST`;
      },
    },
    ContentService: {
      MimeType: { JSON: "JSON" },
      createTextOutput: (txt) => ({
        setMimeType: () => ({
          getContent: () => txt,
          json: () => JSON.parse(txt),
        }),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {
          if (lockBusy) {
            throw new Error("Lock timeout");
          }
          lockBusy = true;
          lockAcquisitions++;
          activeHolders++;
          if (activeHolders > maxConcurrentHolders) {
            maxConcurrentHolders = activeHolders;
          }
        },
        releaseLock: () => {
          if (lockBusy) {
            activeHolders--;
            lockBusy = false;
          }
        },
      }),
    },
    MailApp: {
      sendEmail: (opts) => {
        if (mailThrows) throw new Error("Mail quota exceeded");
        sentEmails.push(opts);
      },
    },
    Logger: {
      log: (m) => logs.push(String(m)),
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  return {
    sandbox,
    scriptProps,
    sheets,
    get rows() {
      return sheets.get("Registrations")?.rows ?? [];
    },
    driveFiles,
    sentEmails,
    getFrozenRows: () => sheets.get("Registrations")?.getFrozenRows() ?? 0,
    setMailThrows: (v) => {
      mailThrows = v;
    },
    setDriveThrows: (v) => {
      driveThrows = v;
    },
    getLockStats: () => ({ lockAcquisitions, maxConcurrentHolders }),
    callGet: () => sandbox.doGet().json(),
    callPost: (payload) =>
      sandbox
        .doPost({
          postData: { contents: JSON.stringify(payload) },
        })
        .json(),
  };
}

let txnCounter = 1;
function nextTxn(prefix = "UTR432198") {
  return `${prefix}${String(txnCounter++).padStart(4, "0")}`;
}

function makeMembers(count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      fullName: `Member ${i + 2}`,
      phone: `912345678${i}`,
      email: `mem${i + 2}_${txnCounter}@kahe.edu`,
    });
  }
  return list;
}

function makeValidPayload(overrides = {}) {
  return {
    action: "register",
    paymentMode: "required",
    token: "test-secret-token",
    submissionKey: `sub-key-${txnCounter}`,
    elapsedMs: 5200,
    honeypot: "",
    eventId: "hackathon",
    eventName: "Hackathon",
    eventCategory: "Day 1 — Technical",
    expoProjectTitle: "",
    teamName: "Neural Sparks",
    rotaractor: "Yes",
    rotaractClubName: "Rotaract Club of KAHE",
    college: "Karpagam Academy of Higher Education",
    department: "AI & Data Science",
    yearOfStudy: "3rd",
    teamSize: 2,
    feePerPerson: 100,
    totalAmountInr: 200,
    transactionId: nextTxn(),
    paymentProof: {
      fileName: "receipt.png",
      mimeType: "image/png",
      base64: SAMPLE_PNG_BASE64,
    },
    leader: {
      fullName: "Aarav Kumar",
      phone: "+91 98765 43210",
      email: "Aarav@KAHE.edu",
    },
    members: [
      {
        fullName: "Diya Nair",
        phone: "91234-56789",
        email: "diya@kahe.edu",
      },
    ],
    consent: true,
    ...overrides,
  };
}

function makeDeferredPayload(overrides = {}) {
  return makeValidPayload({
    paymentMode: "deferred",
    transactionId: "",
    paymentProof: null,
    ...overrides,
  });
}

async function runTests() {
  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  const validation = loadTsModule("src/lib/registration-validation.ts");

  await test("1. Client team size bounds (Datathon 2, AI Quiz 1, Hackathon 2-4, Free Fire 4, Reel 1-2, Debate 1, Expo 1-5)", async () => {
    assert.deepEqual(validation.getAllowedTeamSizeBounds("datathon"), { min: 2, max: 2 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("ai-quiz"), { min: 1, max: 1 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("hackathon"), { min: 2, max: 4 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("esports"), { min: 4, max: 4 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("reel-making"), { min: 1, max: 2 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("debate"), { min: 1, max: 1 });
    assert.deepEqual(validation.getAllowedTeamSizeBounds("expo"), { min: 1, max: 5 });

    const baseForm = {
      eventId: "hackathon",
      expoProjectTitle: "",
      teamName: "Byte Force",
      isRotaractor: "no",
      rotaractClubName: "",
      college: "KAHE",
      department: "AI & DS",
      yearOfStudy: "2nd",
      leader: { fullName: "Karthik R", phone: "+91 98765 43210", email: "Karthik@kahe.edu" },
      members: [{ id: "m1", fullName: "Ananya", phone: "9876500001", email: "a@kahe.edu" }],
      transactionId: "",
      paymentProof: null,
      consent: true,
    };

    assert.deepEqual(validation.validateRegistrationForm(baseForm, { requirePayment: false }), {});
    const soloHack = validation.validateRegistrationForm({ ...baseForm, members: [] }, { requirePayment: false });
    assert.ok(soloHack.teamSize);

    // E-Sports fixed squad of 4 -> ₹200 (5th member rejected)
    const squad4Form = {
      ...baseForm,
      eventId: "esports",
      members: [
        { id: "m1", fullName: "P2", phone: "9876500001", email: "p2@kahe.edu" },
        { id: "m2", fullName: "P3", phone: "9876500002", email: "p3@kahe.edu" },
        { id: "m3", fullName: "P4", phone: "9876500003", email: "p4@kahe.edu" },
      ],
    };
    assert.deepEqual(validation.validateRegistrationForm(squad4Form, { requirePayment: false }), {});
    const squad4Payload = validation.buildSubmissionPayload(
      squad4Form,
      { token: "t", submissionKey: "k", elapsedMs: 4000, honeypot: "" },
      { requirePayment: false }
    );
    assert.equal(squad4Payload.teamSize, 4);
    assert.equal(squad4Payload.feePerPerson, 50);
    assert.equal(squad4Payload.totalAmountInr, 200);
    const squad5Errs = validation.validateRegistrationForm(
      {
        ...squad4Form,
        members: [
          ...squad4Form.members,
          { id: "m4", fullName: "Extra 5", phone: "9876500004", email: "p5@kahe.edu" },
        ],
      },
      { requirePayment: false }
    );
    assert.ok(squad5Errs.teamSize);
  });

  await test("2. Backend enforces Rulebook v1.1 team sizes & writes 32 columns including Member 5", async () => {
    const env = createAppsScriptSandbox();

    // Datathon solo or trio -> rejected (fixed 2)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "datathon", teamSize: 1, members: [] })).code,
      "VALIDATION_ERROR"
    );
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "datathon", teamSize: 3, members: makeMembers(2) })).code,
      "VALIDATION_ERROR"
    );
    // Hackathon solo -> rejected (needs 2-4)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "hackathon", teamSize: 1, members: [] })).code,
      "VALIDATION_ERROR"
    );
    // AI Quiz duo -> rejected (solo only)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "ai-quiz", teamSize: 2 })).code,
      "VALIDATION_ERROR"
    );
    // Debate duo -> rejected (solo only)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "debate", teamSize: 2 })).code,
      "VALIDATION_ERROR"
    );
    // Video Creation team of 3 -> rejected (1-2)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "reel-making", teamSize: 3, members: makeMembers(2) })).code,
      "VALIDATION_ERROR"
    );
    // E-Sports duo or 5-player -> rejected (strictly 4)
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "esports", teamSize: 2 })).code,
      "VALIDATION_ERROR"
    );
    assert.equal(
      env.callPost(makeDeferredPayload({ eventId: "esports", teamSize: 5, members: makeMembers(4) })).code,
      "VALIDATION_ERROR"
    );

    // Valid Project Expo team of 5 -> succeeds with Rs 500 & 32 columns
    const res = env.callPost(
      makeDeferredPayload({
        submissionKey: "expo-5",
        eventId: "expo",
        eventName: "Project Expo",
        eventCategory: "Day 2 — Expo",
        expoProjectTitle: "Solar Microgrid AI",
        teamSize: 5,
        members: makeMembers(4),
      })
    );
    assert.equal(res.ok, true);
    assert.equal(res.registrationId, "SPK-0001");
    assert.equal(res.paymentStatus, "Awaiting Payment");
    assert.equal(res.amountInr, 500);
    assert.equal(env.driveFiles.length, 0);

    const row = env.rows[1];
    assert.equal(row.length, 32);
    assert.equal(row[24], "Member 5");
    assert.equal(row[27], 500);
    assert.equal(row[28], "Awaiting Payment");
    assert.equal(row[29], "");
    assert.equal(row[30], "");

    const expoSheet = env.sheets.get("Student Expo");
    assert.ok(expoSheet);
    assert.equal(expoSheet.rows.length, 2);
    assert.equal(expoSheet.rows[1][28], "Awaiting Payment");
  });

  await test("3. Phase 2 confirm_payment matches ID+Email, saves Drive proof, updates 32-col master + event tab", async () => {
    const env = createAppsScriptSandbox();
    env.callPost(
      makeDeferredPayload({
        submissionKey: "def-1",
        eventId: "expo",
        eventName: "Project Expo",
        eventCategory: "Day 2 — Expo",
        expoProjectTitle: "Solar Microgrid AI",
      })
    );

    // Wrong email -> NOT_FOUND
    const wrongEmail = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0001",
      leaderEmail: "someoneelse@kahe.edu",
      transactionId: "UTR55667788",
      paymentProof: {
        fileName: "proof.jpg",
        mimeType: "image/jpeg",
        base64: SAMPLE_JPG_BASE64,
      },
    });
    assert.equal(wrongEmail.ok, false);
    assert.equal(wrongEmail.code, "NOT_FOUND");

    // Non-JPG/PNG proof -> VALIDATION_ERROR
    const badMime = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0001",
      leaderEmail: "aarav@kahe.edu",
      transactionId: "UTR55667788",
      paymentProof: {
        fileName: "proof.pdf",
        mimeType: "application/pdf",
        base64: SAMPLE_PNG_BASE64,
      },
    });
    assert.equal(badMime.ok, false);
    assert.equal(badMime.code, "VALIDATION_ERROR");

    // Valid confirmation -> updates BOTH Registrations and Student Expo tabs
    const okConfirm = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "spk-0001",
      leaderEmail: "  AARAV@kahe.edu ",
      transactionId: "UTR55667788",
      paymentProof: {
        fileName: "proof.jpg",
        mimeType: "image/jpeg",
        base64: SAMPLE_JPG_BASE64,
      },
    });
    assert.equal(okConfirm.ok, true);
    assert.equal(okConfirm.registrationId, "SPK-0001");
    assert.equal(okConfirm.paymentStatus, "Pending Verification");
    assert.equal(env.driveFiles.length, 1);

    assert.equal(env.rows[1][28], "Pending Verification");
    assert.equal(env.rows[1][29], "UTR55667788");
    assert.equal(env.rows[1][30], env.driveFiles[0].url);

    const expoSheet = env.sheets.get("Student Expo");
    assert.equal(expoSheet.rows[1][28], "Pending Verification");
    assert.equal(expoSheet.rows[1][29], "UTR55667788");
    assert.equal(expoSheet.rows[1][30], env.driveFiles[0].url);

    // Retry with same Transaction ID -> deduped cleanly
    const dedup = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0001",
      leaderEmail: "aarav@kahe.edu",
      transactionId: "UTR55667788",
      paymentProof: {
        fileName: "proof.jpg",
        mimeType: "image/jpeg",
        base64: SAMPLE_JPG_BASE64,
      },
    });
    assert.equal(dedup.ok, true);
    assert.equal(dedup.deduped, true);
    assert.equal(env.driveFiles.length, 1);

    // Second different txn for SPK-0001 -> ALREADY_SUBMITTED
    const secondTxn = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0001",
      leaderEmail: "aarav@kahe.edu",
      transactionId: "UTR99999999",
      paymentProof: {
        fileName: "proof.jpg",
        mimeType: "image/jpeg",
        base64: SAMPLE_JPG_BASE64,
      },
    });
    assert.equal(secondTxn.ok, false);
    assert.equal(secondTxn.code, "ALREADY_SUBMITTED");

    // Reuse UTR55667788 on SPK-0002 -> DUPLICATE_TRANSACTION
    env.callPost(
      makeDeferredPayload({
        submissionKey: "def-2",
        teamName: "Second Squad",
        leader: { fullName: "Priya", phone: "9876511111", email: "priya@kahe.edu" },
        members: [{ fullName: "Rohan M", phone: "9876522222", email: "rohan@kahe.edu" }],
      })
    );
    const reuseTxn = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0002",
      leaderEmail: "priya@kahe.edu",
      transactionId: "utr55667788",
      paymentProof: {
        fileName: "proof.jpg",
        mimeType: "image/jpeg",
        base64: SAMPLE_JPG_BASE64,
      },
    });
    assert.equal(reuseTxn.ok, false);
    assert.equal(reuseTxn.code, "DUPLICATE_TRANSACTION");
  });

  await test("4. Phase 2 PAYMENT_REQUIRED=true enforces proof & E-Sports 4-player submission", async () => {
    const env = createAppsScriptSandbox();
    env.scriptProps.set("PAYMENT_REQUIRED", "true");

    assert.equal(env.callPost(makeValidPayload({ token: "wrong" })).code, "UNAUTHORIZED");
    assert.equal(env.callPost(makeValidPayload({ elapsedMs: 1200 })).code, "TOO_FAST");

    const noProof = env.callPost(makeDeferredPayload());
    assert.equal(noProof.ok, false);
    assert.equal(noProof.code, "VALIDATION_ERROR");

    const validReq = env.callPost(
      makeValidPayload({
        submissionKey: "esports-req-1",
        eventId: "esports",
        eventName: "E-Sports: Free Fire MAX",
        teamSize: 4,
        members: makeMembers(3),
      })
    );
    assert.equal(validReq.ok, true);
    assert.equal(validReq.amountInr, 200);
    assert.equal(validReq.paymentStatus, "Pending Verification");
    assert.ok(env.sheets.get("E-Sports"));
    assert.equal(env.driveFiles.length, 1);
  });

  await test("5. Honeypot filled silently drops submission without Drive upload or sheet write", async () => {
    const env = createAppsScriptSandbox();
    const res = env.callPost(makeValidPayload({ honeypot: "http://spam.example" }));
    assert.equal(res.ok, true);
    assert.equal(res.registrationId, "");
    assert.equal(env.rows.length, 0);
    assert.equal(env.driveFiles.length, 0);
    assert.equal(env.sentEmails.length, 0);
  });

  await test("6. 1-of-7 event rule & duplicate Transaction ID rejected without orphan Drive files", async () => {
    const env = createAppsScriptSandbox();
    const first = env.callPost(
      makeValidPayload({
        submissionKey: "d1-quiz",
        eventId: "ai-quiz",
        teamName: "",
        teamSize: 1,
        transactionId: "UTR_UNIQUE_001",
        members: [],
      })
    );
    assert.equal(first.ok, true);
    assert.equal(env.driveFiles.length, 1);

    const expoAttempt = env.callPost(
      makeDeferredPayload({
        submissionKey: "d2-expo-blocked",
        eventId: "expo",
        expoProjectTitle: "Vision Assist Drone",
        teamName: "Expo Squad",
        teamSize: 2,
      })
    );
    assert.equal(expoAttempt.ok, false);
    assert.equal(expoAttempt.code, "DUPLICATE_EMAIL");

    const dupTxn = env.callPost(
      makeValidPayload({
        submissionKey: "dup-txn-attempt",
        teamName: "Other Squad",
        transactionId: "  utr_unique_001 ",
        leader: { fullName: "Priya S", phone: "9876511111", email: "priya@kahe.edu" },
      })
    );
    assert.equal(dupTxn.ok, false);
    assert.equal(dupTxn.code, "DUPLICATE_TRANSACTION");
    assert.equal(env.driveFiles.length, 1);
  });

  await test("7. Idempotent retry, Drive failure safety, capacity full, deadline & manual close", async () => {
    const env = createAppsScriptSandbox();
    const first = env.callPost(makeValidPayload({ submissionKey: "retry-1" }));
    assert.equal(first.registrationId, "SPK-0001");

    const retry = env.callPost(makeValidPayload({ submissionKey: "retry-1" }));
    assert.equal(retry.ok, true);
    assert.equal(retry.deduped, true);
    assert.equal(retry.registrationId, "SPK-0001");
    assert.equal(env.driveFiles.length, 1);

    env.setDriveThrows(true);
    const uploadFail = env.callPost(
      makeValidPayload({
        submissionKey: "drive-fail",
        teamName: "Upload Fail Team",
        leader: { fullName: "Fail", phone: "9888866666", email: "fail@kahe.edu" },
        members: [{ fullName: "Fail M2", phone: "9888866667", email: "failm2@kahe.edu" }],
      })
    );
    assert.equal(uploadFail.ok, false);
    assert.equal(uploadFail.code, "UPLOAD_ERROR");
    assert.equal(env.rows.length, 2);
    env.setDriveThrows(false);

    env.scriptProps.set("CAPACITY", "1");
    assert.equal(env.callGet().reason, "FULL");
    assert.equal(
      env.callPost(
        makeDeferredPayload({
          submissionKey: "late-cap",
          teamName: "Late Team",
          leader: { fullName: "Late", phone: "9888877777", email: "late@kahe.edu" },
        })
      ).code,
      "FULL"
    );

    env.scriptProps.set("CAPACITY", "200");
    env.scriptProps.set("REGISTRATION_OPEN", "false");
    assert.equal(env.callGet().reason, "CLOSED");
    assert.equal(env.callPost(makeDeferredPayload({ submissionKey: "man-closed" })).code, "CLOSED");

    env.scriptProps.set("REGISTRATION_OPEN", "true");
    env.scriptProps.set("DEADLINE_IST", "2026-01-01T23:59:59+05:30");
    assert.equal(env.callGet().reason, "CLOSED");
    assert.equal(env.callPost(makeDeferredPayload({ submissionKey: "past-dl" })).code, "CLOSED");
  });

  await test("8. Near-simultaneous submissions lock cleanly & MailApp errors never fail registration", async () => {
    const env = createAppsScriptSandbox();
    env.setMailThrows(true);

    const [r1, r2] = await Promise.all([
      Promise.resolve().then(() =>
        env.callPost(
          makeDeferredPayload({
            submissionKey: "sim-1",
            teamName: "Team One",
            leader: { fullName: "Lead One", phone: "9876500001", email: "l1@kahe.edu" },
            members: [{ fullName: "Mem One", phone: "9876500002", email: "m1@kahe.edu" }],
          })
        )
      ),
      Promise.resolve().then(() =>
        env.callPost(
          makeDeferredPayload({
            submissionKey: "sim-2",
            teamName: "Team Two",
            leader: { fullName: "Lead Two", phone: "9876500003", email: "l2@kahe.edu" },
            members: [{ fullName: "Mem Two", phone: "9876500004", email: "m2@kahe.edu" }],
          })
        )
      ),
    ]);

    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r1.registrationId, "SPK-0001");
    assert.equal(r2.registrationId, "SPK-0002");
    assert.equal(env.getLockStats().maxConcurrentHolders, 1);
  });

  await test("9. E-Sports 30-team cap (configurable via ESPORTS_CAPACITY) rejects excess with EVENT_FULL while keeping other events open", async () => {
    const env = createAppsScriptSandbox();

    // 1. Default ESPORTS_CAPACITY allows registration & doGet reports fullEvents: []
    const initStatus = env.callGet();
    assert.equal(initStatus.ok, true);
    assert.deepEqual(initStatus.fullEvents, []);

    // 2. Set ESPORTS_CAPACITY to 2 and seed 1 historical "E-Sports" row + 1 new squad
    env.scriptProps.set("ESPORTS_CAPACITY", "2");
    const masterSheet = env.sandbox.getSheet_(env.sandbox.getConfig_());
    const historicalRow = new Array(32).fill("");
    historicalRow[0] = "2026-12-10 10:00:00 IST";
    historicalRow[1] = "SPK-0001";
    historicalRow[2] = "Day 1 — Non-Technical";
    historicalRow[3] = "E-Sports";
    historicalRow[5] = "Old Legends";
    historicalRow[11] = "4";
    historicalRow[12] = "Hist Lead";
    historicalRow[13] = "9876500100";
    historicalRow[14] = "histff@kahe.edu";
    masterSheet.appendRow(historicalRow);

    const ff2 = env.callPost(
      makeDeferredPayload({
        submissionKey: "ff-2",
        eventId: "esports",
        eventName: "E-Sports: Free Fire MAX",
        teamName: "Booyah Squad",
        teamSize: 4,
        leader: { fullName: "Lead FF2", phone: "9876500200", email: "ff2@kahe.edu" },
        members: makeMembers(3),
      })
    );
    assert.equal(ff2.ok, true);
    assert.equal(ff2.registrationId, "SPK-0002");

    // 3. doGet now keeps overall open=true while flagging esports in fullEvents
    const statusFull = env.callGet();
    assert.equal(statusFull.open, true);
    assert.equal(statusFull.reason, "OPEN");
    assert.deepEqual(statusFull.fullEvents, ["esports"]);

    // 4. Idempotent retry of squad #2 still succeeds
    const ff2Retry = env.callPost(
      makeDeferredPayload({
        submissionKey: "ff-2",
        eventId: "esports",
        eventName: "E-Sports: Free Fire MAX",
        teamName: "Booyah Squad",
        teamSize: 4,
        leader: { fullName: "Lead FF2", phone: "9876500200", email: "ff2@kahe.edu" },
        members: makeMembers(3),
      })
    );
    assert.equal(ff2Retry.ok, true);
    assert.equal(ff2Retry.deduped, true);

    // 5. 3rd E-Sports squad is rejected with EVENT_FULL without adding a row
    const rowsBeforeReject = env.rows.length;
    const esportsTabBefore = env.sheets.get("E-Sports").rows.length;
    const ff3 = env.callPost(
      makeDeferredPayload({
        submissionKey: "ff-3",
        eventId: "esports",
        eventName: "E-Sports: Free Fire MAX",
        teamName: "Late Drop",
        teamSize: 4,
        leader: { fullName: "Lead FF3", phone: "9876500300", email: "ff3@kahe.edu" },
        members: makeMembers(3),
      })
    );
    assert.equal(ff3.ok, false);
    assert.equal(ff3.code, "EVENT_FULL");
    assert.equal(ff3.eventId, "esports");
    assert.equal(ff3.field, "eventId");
    assert.ok(ff3.message.includes("Maximum registrations reached"));
    assert.ok(ff3.fullEvents.includes("esports"));
    assert.equal(env.rows.length, rowsBeforeReject);
    assert.equal(env.sheets.get("E-Sports").rows.length, esportsTabBefore);

    // 6. Other events remain completely open
    const hackOk = env.callPost(
      makeDeferredPayload({
        submissionKey: "hack-still-open",
        eventId: "hackathon",
        eventName: "Hackathon",
        teamName: "Green Devs",
        teamSize: 2,
        leader: { fullName: "Hack Lead", phone: "9876500400", email: "hacklead@kahe.edu" },
        members: [{ fullName: "Hack M2", phone: "9876500401", email: "hackm2@kahe.edu" }],
      })
    );
    assert.equal(hackOk.ok, true);

    // 7. Existing E-Sports squad can still submit Phase 2 payment proof even while E-Sports is full
    const confirmFf2 = env.callPost({
      action: "confirm_payment",
      token: "test-secret-token",
      elapsedMs: 4000,
      honeypot: "",
      registrationId: "SPK-0002",
      leaderEmail: "ff2@kahe.edu",
      transactionId: "UTRFF0002",
      paymentProof: {
        fileName: "ff2.png",
        mimeType: "image/png",
        base64: SAMPLE_PNG_BASE64,
      },
    });
    assert.equal(confirmFf2.ok, true);

    // 8. Concurrent race on last E-Sports spot: only 1 succeeds, other gets EVENT_FULL
    const raceEnv = createAppsScriptSandbox();
    raceEnv.scriptProps.set("ESPORTS_CAPACITY", "1");
    const [raceA, raceB] = await Promise.all([
      Promise.resolve().then(() =>
        raceEnv.callPost(
          makeDeferredPayload({
            submissionKey: "race-ff-1",
            eventId: "esports",
            eventName: "E-Sports: Free Fire MAX",
            teamName: "Alpha Squad",
            teamSize: 4,
            leader: { fullName: "Alpha 1", phone: "9876501001", email: "alpha1@kahe.edu" },
            members: [
              { fullName: "A2", phone: "9876501002", email: "a2@kahe.edu" },
              { fullName: "A3", phone: "9876501003", email: "a3@kahe.edu" },
              { fullName: "A4", phone: "9876501004", email: "a4@kahe.edu" },
            ],
          })
        )
      ),
      Promise.resolve().then(() =>
        raceEnv.callPost(
          makeDeferredPayload({
            submissionKey: "race-ff-2",
            eventId: "esports",
            eventName: "E-Sports: Free Fire MAX",
            teamName: "Beta Squad",
            teamSize: 4,
            leader: { fullName: "Beta 1", phone: "9876502001", email: "beta1@kahe.edu" },
            members: [
              { fullName: "B2", phone: "9876502002", email: "b2@kahe.edu" },
              { fullName: "B3", phone: "9876502003", email: "b3@kahe.edu" },
              { fullName: "B4", phone: "9876502004", email: "b4@kahe.edu" },
            ],
          })
        )
      ),
    ]);
    assert.equal(raceA.ok, true);
    assert.equal(raceB.ok, false);
    assert.equal(raceB.code, "EVENT_FULL");
    assert.equal(raceEnv.rows.length, 2); // 1 header + 1 data row
  });

  await test("10. Tier 1 security: duplicate member email/phone across events blocked, spoofed image magic bytes rejected, doGet omits live counts", async () => {
    const env = createAppsScriptSandbox();

    // 1. doGet omits raw registered/capacity/spotsLeft counts
    const status = env.callGet();
    assert.equal(status.ok, true);
    assert.equal(status.open, true);
    assert.equal(status.reason, "OPEN");
    assert.deepEqual(status.fullEvents, []);
    assert.equal("registered" in status, false);
    assert.equal("capacity" in status, false);
    assert.equal("spotsLeft" in status, false);

    // 2. Register a 2-member Hackathon team (Lead A + Member B)
    const first = env.callPost(
      makeDeferredPayload({
        submissionKey: "t10-first",
        eventId: "hackathon",
        eventName: "Hackathon",
        teamName: "Shield Squad",
        teamSize: 2,
        leader: { fullName: "Lead Alpha", phone: "9876543210", email: "lead.alpha@kahe.edu" },
        members: [{ fullName: "Member Beta", phone: "9876543211", email: "member.beta@kahe.edu" }],
      })
    );
    assert.equal(first.ok, true);
    assert.equal("registered" in first, false);
    assert.equal("spotsLeft" in first, false);

    // 3. Reusing Member B's email as Leader in another event -> DUPLICATE_EMAIL on leader.email
    const dupMemberAsLeader = env.callPost(
      makeDeferredPayload({
        submissionKey: "t10-dup-m-lead",
        eventId: "ai-quiz",
        eventName: "AI Quiz (AIQ)",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Member Beta", phone: "9876509999", email: "  MEMBER.BETA@kahe.edu " },
        members: [],
      })
    );
    assert.equal(dupMemberAsLeader.ok, false);
    assert.equal(dupMemberAsLeader.code, "DUPLICATE_EMAIL");
    assert.equal(dupMemberAsLeader.field, "leader.email");

    // 4. Reusing Lead A's email as Member 2 in another team -> DUPLICATE_EMAIL on members.0.email
    const dupLeaderAsMember = env.callPost(
      makeDeferredPayload({
        submissionKey: "t10-dup-l-mem",
        eventId: "datathon",
        eventName: "Datathon",
        teamName: "Data Ninjas",
        teamSize: 2,
        leader: { fullName: "Fresh Lead", phone: "9876508888", email: "fresh.lead@kahe.edu" },
        members: [{ fullName: "Lead Alpha", phone: "9876508889", email: "lead.alpha@kahe.edu" }],
      })
    );
    assert.equal(dupLeaderAsMember.ok, false);
    assert.equal(dupLeaderAsMember.code, "DUPLICATE_EMAIL");
    assert.equal(dupLeaderAsMember.field, "members.0.email");

    // 5. New email + existing Member B phone (formatted with +91 & spaces) -> DUPLICATE_PHONE
    const dupPhone = env.callPost(
      makeDeferredPayload({
        submissionKey: "t10-dup-phone",
        eventId: "debate",
        eventName: "Debate Competition",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Alt Alias", phone: "+91 98765 43211", email: "alt.email@kahe.edu" },
        members: [],
      })
    );
    assert.equal(dupPhone.ok, false);
    assert.equal(dupPhone.code, "DUPLICATE_PHONE");
    assert.equal(dupPhone.field, "leader.phone");

    // 6. Spoofed payment proof (text/PNG bytes labeled image/jpeg) rejected before Drive upload
    const spoofedText = env.callPost(
      makeValidPayload({
        submissionKey: "t10-spoof-txt",
        eventId: "debate",
        eventName: "Debate Competition",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Clean User", phone: "9876507777", email: "clean.user@kahe.edu" },
        members: [],
        paymentProof: {
          fileName: "evil.jpg",
          mimeType: "image/jpeg",
          base64: Buffer.from("not a real jpeg file at all").toString("base64"),
        },
      })
    );
    assert.equal(spoofedText.ok, false);
    assert.equal(spoofedText.code, "VALIDATION_ERROR");
    assert.equal(spoofedText.field, "paymentProof");
    assert.equal(env.driveFiles.length, 0);

    const pngAsJpg = env.callPost(
      makeValidPayload({
        submissionKey: "t10-png-as-jpg",
        eventId: "debate",
        eventName: "Debate Competition",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Clean User", phone: "9876507777", email: "clean.user@kahe.edu" },
        members: [],
        paymentProof: {
          fileName: "fake.jpg",
          mimeType: "image/jpeg",
          base64: SAMPLE_PNG_BASE64,
        },
      })
    );
    assert.equal(pngAsJpg.ok, false);
    assert.equal(pngAsJpg.code, "VALIDATION_ERROR");
    assert.equal(pngAsJpg.field, "paymentProof");
    assert.equal(env.driveFiles.length, 0);

    // 7. Genuine JPEG and genuine PNG magic bytes both pass cleanly
    const validJpg = env.callPost(
      makeValidPayload({
        submissionKey: "t10-real-jpg",
        eventId: "debate",
        eventName: "Debate Competition",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Real Jpg", phone: "9876507777", email: "real.jpg@kahe.edu" },
        members: [],
        paymentProof: {
          fileName: "real.jpg",
          mimeType: "image/jpeg",
          base64: SAMPLE_JPG_BASE64,
        },
      })
    );
    assert.equal(validJpg.ok, true);
    assert.equal(env.driveFiles.length, 1);

    const validPng = env.callPost(
      makeValidPayload({
        submissionKey: "t10-real-png",
        eventId: "ai-quiz",
        eventName: "AI Quiz (AIQ)",
        teamName: "",
        teamSize: 1,
        leader: { fullName: "Real Png", phone: "9876507778", email: "real.png@kahe.edu" },
        members: [],
        paymentProof: {
          fileName: "real.png",
          mimeType: "image/png",
          base64: SAMPLE_PNG_BASE64,
        },
      })
    );
    assert.equal(validPng.ok, true);
    assert.equal(env.driveFiles.length, 2);
  });

  console.log(`\nAll ${passed} automated SPARKON 2K26 tests passed!`);
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
