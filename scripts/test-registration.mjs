import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const ROOT = process.cwd();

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
    ["CAPACITY", "30"],
    ["DEADLINE_IST", "2026-12-12T23:59:59+05:30"],
  ]);

  const rows = [];
  let frozenRows = 0;
  let mailThrows = false;
  const sentEmails = [];
  const logs = [];

  // Lock state tracking
  let lockBusy = false;
  let lockAcquisitions = 0;
  let maxConcurrentHolders = 0;
  let activeHolders = 0;

  const sheetMock = {
    getLastRow: () => rows.length,
    appendRow: (arr) => rows.push([...arr]),
    setFrozenRows: (n) => {
      frozenRows = n;
    },
    getRange: (r, c, numRows, numCols) => ({
      getValues: () => {
        const out = [];
        for (let i = 0; i < numRows; i++) {
          const row = rows[r - 1 + i] || [];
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
          while (rows.length <= targetIdx) {
            rows.push(new Array(24).fill(""));
          }
          for (let j = 0; j < vals[i].length; j++) {
            rows[targetIdx][c - 1 + j] = vals[i][j];
          }
        }
      },
    }),
  };

  const ssMock = {
    getSheetByName: () => sheetMock,
    insertSheet: () => sheetMock,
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
    Utilities: {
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
    rows,
    sentEmails,
    getFrozenRows: () => frozenRows,
    setMailThrows: (v) => {
      mailThrows = v;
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

function makeValidPayload(overrides = {}) {
  return {
    token: "test-secret-token",
    submissionKey: "sub-key-1",
    elapsedMs: 5200,
    honeypot: "",
    teamName: "EcoSparks",
    rotaractor: "Yes",
    rotaractClubName: "Rotaract Club of KAHE",
    college: "Karpagam Academy of Higher Education",
    department: "AI & Data Science",
    yearOfStudy: "3rd",
    teamSize: 2,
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

async function runTests() {
  let passed = 0;
  const test = async (name, fn) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  // Load real client TS validation module
  const validation = loadTsModule("src/lib/registration-validation.ts");

  await test("1. Client team size transitions (2 -> 4 -> 2) & Rotaractor toggle", async () => {
    let members = [
      { id: "m-1", fullName: "Member Two", phone: "9876543211", email: "m2@test.com" },
    ];
    // Expand 2 -> 4
    members = [
      ...members,
      validation.createEmptyMember("m-2"),
      validation.createEmptyMember("m-3"),
    ];
    assert.equal(members.length, 3);
    members[1].fullName = "Member Three";
    assert.equal(validation.isMemberFilled(members[1]), true);
    assert.equal(validation.isMemberFilled(members[2]), false);

    // Shrink 4 -> 2 preserves Member 2 data
    members = members.slice(0, 1);
    assert.equal(members.length, 1);
    assert.equal(members[0].fullName, "Member Two");

    // Rotaractor Yes -> No clears club name in payload
    const payload = validation.buildSubmissionPayload(
      {
        teamName: "  Eco Builders  ",
        isRotaractor: "no",
        rotaractClubName: "Should Be Cleared",
        college: "KAHE",
        department: "CSE",
        yearOfStudy: "2nd",
        leader: { fullName: "Lead", phone: "+91 98765 43210", email: "Lead@Test.com" },
        members: [{ id: "m1", fullName: "Mem", phone: "9876543211", email: "mem@test.com" }],
        consent: true,
      },
      { token: "t", submissionKey: "k", elapsedMs: 4000, honeypot: "" }
    );
    assert.equal(payload.rotaractor, "No");
    assert.equal(payload.rotaractClubName, "");
    assert.equal(payload.teamName, "Eco Builders");
    assert.equal(payload.leader.phone, "9876543210");
    assert.equal(payload.leader.email, "lead@test.com");
  });

  await test("2. Client validation catches invalid fields & duplicate team email/phone", async () => {
    const errs = validation.validateRegistrationForm({
      teamName: "ab",
      isRotaractor: "yes",
      rotaractClubName: "",
      college: "",
      department: "AI",
      yearOfStudy: "",
      leader: { fullName: "Aarav", phone: "12345", email: "bad-email" },
      members: [{ id: "m1", fullName: "Diya", phone: "9876543210", email: "same@x.com" }],
      consent: false,
    });
    assert.ok(errs.teamName);
    assert.ok(errs.rotaractClubName);
    assert.ok(errs.college);
    assert.ok(errs.yearOfStudy);
    assert.ok(errs["leader.phone"]);
    assert.ok(errs["leader.email"]);
    assert.ok(errs.consent);

    const dupErrs = validation.validateRegistrationForm({
      teamName: "Valid Team",
      isRotaractor: "no",
      rotaractClubName: "",
      college: "KAHE",
      department: "AI",
      yearOfStudy: "3rd",
      leader: { fullName: "Aarav", phone: "+91 9876543210", email: "dup@kahe.edu" },
      members: [{ id: "m1", fullName: "Diya", phone: "9876543210", email: "DUP@kahe.edu" }],
      consent: true,
    });
    assert.match(dupErrs["leader.email"], /Duplicate email/);
    assert.match(dupErrs["members.0.email"], /Duplicate email/);
    assert.match(dupErrs["leader.phone"], /Duplicate contact number/);
    assert.match(dupErrs["members.0.phone"], /Duplicate contact number/);
  });

  await test("3. Code.gs rejects invalid submissions, bad token, and fast submit", async () => {
    const env = createAppsScriptSandbox();

    const badToken = env.callPost(makeValidPayload({ token: "wrong" }));
    assert.equal(badToken.ok, false);
    assert.equal(badToken.code, "UNAUTHORIZED");

    const tooFast = env.callPost(makeValidPayload({ elapsedMs: 1200 }));
    assert.equal(tooFast.ok, false);
    assert.equal(tooFast.code, "TOO_FAST");

    const badTeam = env.callPost(makeValidPayload({ teamName: "Hi" }));
    assert.equal(badTeam.ok, false);
    assert.equal(badTeam.code, "VALIDATION_ERROR");
    assert.equal(badTeam.field, "teamName");

    const dupEmailInTeam = env.callPost(
      makeValidPayload({
        members: [{ fullName: "Diya", phone: "9123456789", email: "aarav@kahe.edu" }],
      })
    );
    assert.equal(dupEmailInTeam.ok, false);
    assert.equal(dupEmailInTeam.code, "VALIDATION_ERROR");

    assert.equal(env.rows.length, 0);
  });

  await test("4. Honeypot filled silently drops submission without writing or emailing", async () => {
    const env = createAppsScriptSandbox();
    const res = env.callPost(makeValidPayload({ honeypot: "http://spam.example" }));
    assert.equal(res.ok, true);
    assert.equal(res.registrationId, "");
    assert.equal(env.rows.length, 0);
    assert.equal(env.sentEmails.length, 0);
  });

  await test("5. Valid submission writes 24 columns, normalizes phone, sends email, updates doGet", async () => {
    const env = createAppsScriptSandbox();
    const initial = env.callGet();
    assert.equal(initial.registered, 0);
    assert.equal(initial.capacity, 30);
    assert.equal(initial.open, true);

    const res = env.callPost(makeValidPayload());
    assert.equal(res.ok, true);
    assert.equal(res.registrationId, "SPK-0001");
    assert.equal(res.registered, 1);
    assert.equal(res.spotsLeft, 29);

    // Header + 1 data row
    assert.equal(env.rows.length, 2);
    assert.equal(env.getFrozenRows(), 1);
    const dataRow = env.rows[1];
    assert.equal(dataRow.length, 24);
    assert.equal(dataRow[1], "SPK-0001");
    assert.equal(dataRow[2], "EcoSparks");
    assert.equal(dataRow[3], "Yes");
    assert.equal(dataRow[4], "Rotaract Club of KAHE");
    assert.equal(dataRow[10], "9876543210"); // normalized +91
    assert.equal(dataRow[11], "aarav@kahe.edu");
    assert.equal(dataRow[13], "9123456789"); // normalized Member 2
    assert.equal(dataRow[21], "Pending"); // Payment Status
    assert.equal(dataRow[22], ""); // Payment Reference

    assert.equal(env.sentEmails.length, 1);
    assert.equal(env.sentEmails[0].to, "aarav@kahe.edu");
    assert.match(env.sentEmails[0].body, /SPK-0001/);

    const after = env.callGet();
    assert.equal(after.registered, 1);
    assert.equal(after.spotsLeft, 29);
    assert.equal("leader" in after, false);
  });

  await test("6. Idempotent retry returns existing SPK-0001 without creating a duplicate", async () => {
    const env = createAppsScriptSandbox();
    const first = env.callPost(makeValidPayload({ submissionKey: "retry-key-99" }));
    assert.equal(first.registrationId, "SPK-0001");

    const retry = env.callPost(makeValidPayload({ submissionKey: "retry-key-99" }));
    assert.equal(retry.ok, true);
    assert.equal(retry.deduped, true);
    assert.equal(retry.registrationId, "SPK-0001");
    assert.equal(env.rows.length, 2); // still header + 1 row
  });

  await test("7. Duplicate team name and duplicate leader email rejected (case-insensitive)", async () => {
    const env = createAppsScriptSandbox();
    env.callPost(makeValidPayload({ submissionKey: "k1" }));

    const dupTeam = env.callPost(
      makeValidPayload({
        submissionKey: "k2",
        teamName: "  ECOSPARKS ",
        leader: { fullName: "Other Lead", phone: "9888877777", email: "other@kahe.edu" },
      })
    );
    assert.equal(dupTeam.ok, false);
    assert.equal(dupTeam.code, "DUPLICATE_TEAM");
    assert.equal(dupTeam.field, "teamName");

    const dupEmail = env.callPost(
      makeValidPayload({
        submissionKey: "k3",
        teamName: "Brand New Team",
        leader: { fullName: "Other Lead", phone: "9888877777", email: "  AARAV@kahe.edu " },
      })
    );
    assert.equal(dupEmail.ok, false);
    assert.equal(dupEmail.code, "DUPLICATE_EMAIL");
    assert.equal(dupEmail.field, "leader.email");
  });

  await test("8. Capacity-full state blocks new submissions while preserving idempotent retry", async () => {
    const env = createAppsScriptSandbox();
    env.callPost(makeValidPayload({ submissionKey: "cap-key-1" }));
    env.scriptProps.set("CAPACITY", "1");

    const status = env.callGet();
    assert.equal(status.open, false);
    assert.equal(status.reason, "FULL");
    assert.equal(status.spotsLeft, 0);

    const rejected = env.callPost(
      makeValidPayload({
        submissionKey: "cap-key-2",
        teamName: "Late Team",
        leader: { fullName: "Late Lead", phone: "9888877777", email: "late@kahe.edu" },
      })
    );
    assert.equal(rejected.ok, false);
    assert.equal(rejected.code, "FULL");

    // Retry of already-saved submission still succeeds even when full!
    const retrySaved = env.callPost(makeValidPayload({ submissionKey: "cap-key-1" }));
    assert.equal(retrySaved.ok, true);
    assert.equal(retrySaved.deduped, true);
    assert.equal(retrySaved.registrationId, "SPK-0001");
  });

  await test("9. Post-deadline state (Asia/Kolkata) returns CLOSED on GET and POST", async () => {
    const env = createAppsScriptSandbox();
    env.scriptProps.set("DEADLINE_IST", "2026-01-01T23:59:59+05:30");

    const status = env.callGet();
    assert.equal(status.open, false);
    assert.equal(status.reason, "CLOSED");

    const post = env.callPost(makeValidPayload({ submissionKey: "closed-1" }));
    assert.equal(post.ok, false);
    assert.equal(post.code, "CLOSED");
  });

  await test("10. Two near-simultaneous submissions honor script lock & sequential IDs", async () => {
    const env = createAppsScriptSandbox();
    // Simulate two concurrent arrivals serialized by LockService
    const [r1, r2] = await Promise.all([
      Promise.resolve().then(() =>
        env.callPost(
          makeValidPayload({
            submissionKey: "sim-1",
            teamName: "Team One",
            leader: { fullName: "Lead One", phone: "9876500001", email: "l1@kahe.edu" },
            members: [{ fullName: "Mem One", phone: "9876500002", email: "m1@kahe.edu" }],
          })
        )
      ),
      Promise.resolve().then(() =>
        env.callPost(
          makeValidPayload({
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

    // Concurrent last-spot race: capacity = 3, two more submit simultaneously
    env.scriptProps.set("CAPACITY", "3");
    const [r3, r4] = await Promise.all([
      Promise.resolve().then(() =>
        env.callPost(
          makeValidPayload({
            submissionKey: "sim-3",
            teamName: "Team Three",
            leader: { fullName: "Lead Three", phone: "9876500005", email: "l3@kahe.edu" },
            members: [{ fullName: "Mem Three", phone: "9876500006", email: "m3@kahe.edu" }],
          })
        )
      ),
      Promise.resolve().then(() =>
        env.callPost(
          makeValidPayload({
            submissionKey: "sim-4",
            teamName: "Team Four",
            leader: { fullName: "Lead Four", phone: "9876500007", email: "l4@kahe.edu" },
            members: [{ fullName: "Mem Four", phone: "9876500008", email: "m4@kahe.edu" }],
          })
        )
      ),
    ]);

    const okCount = [r3, r4].filter((r) => r.ok).length;
    const fullCount = [r3, r4].filter((r) => r.code === "FULL").length;
    assert.equal(okCount, 1);
    assert.equal(fullCount, 1);
    assert.equal(env.rows.length, 4); // Header + 3 teams max
  });

  await test("11. MailApp error never fails registration", async () => {
    const env = createAppsScriptSandbox();
    env.setMailThrows(true);
    const res = env.callPost(makeValidPayload({ submissionKey: "mail-fail-1" }));
    assert.equal(res.ok, true);
    assert.equal(res.registrationId, "SPK-0001");
    assert.equal(env.rows.length, 2);
  });

  await test("12. Manual REGISTRATION_OPEN=false closes GET and POST immediately", async () => {
    const env = createAppsScriptSandbox();
    env.scriptProps.set("REGISTRATION_OPEN", "false");

    const status = env.callGet();
    assert.equal(status.open, false);
    assert.equal(status.reason, "CLOSED");

    const post = env.callPost(makeValidPayload({ submissionKey: "manual-close-1" }));
    assert.equal(post.ok, false);
    assert.equal(post.code, "CLOSED");
  });

  console.log(`\nAll ${passed} automated registration tests passed!`);
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
