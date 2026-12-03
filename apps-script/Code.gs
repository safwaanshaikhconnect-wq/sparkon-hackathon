/**
 * Sparkon Hackathon — Google Apps Script Registration Backend
 *
 * Event: Sparkon | 14 December 2026 | KAHE, Coimbatore | Theme: UN Sustainable Development Goals
 * Deadline: 12 December 2026, 23:59:59 IST (Asia/Kolkata)
 * Capacity: 30 teams (configurable via Script Property CAPACITY or DEFAULT_CAPACITY below)
 *
 * Deployment:
 *  - Paste into script.google.com bound to your Google Sheet (or set SPREADSHEET_ID Script Property)
 *  - Set Script Property SHARED_TOKEN (required)
 *  - Deploy as Web App: Execute as "Me", Who has access "Anyone"
 */

var DEFAULT_CAPACITY = 30;
var DEFAULT_DEADLINE_IST = "2026-12-12T23:59:59+05:30";
var DEFAULT_SHEET_NAME = "Registrations";
var MIN_ELAPSED_MS = 3000;
var TIMEZONE = "Asia/Kolkata";
var LOCK_TIMEOUT_MS = 15000;

var HEADERS = [
  "Timestamp (IST)",
  "Registration ID",
  "Team Name",
  "Rotaractor",
  "Rotaract Club",
  "College",
  "Department",
  "Year",
  "Team Size",
  "Leader Name",
  "Leader Phone",
  "Leader Email",
  "Member 2 Name",
  "Member 2 Phone",
  "Member 2 Email",
  "Member 3 Name",
  "Member 3 Phone",
  "Member 3 Email",
  "Member 4 Name",
  "Member 4 Phone",
  "Member 4 Email",
  "Payment Status",
  "Payment Reference",
  "Notes",
];

var VALID_YEARS = ["1st", "2nd", "3rd", "4th", "Other"];

function getConfig_() {
  var props = PropertiesService.getScriptProperties();

  var rawCapacity = props.getProperty("CAPACITY");
  var parsedCapacity = parseInt(rawCapacity, 10);
  var capacity =
    !isNaN(parsedCapacity) && parsedCapacity > 0
      ? parsedCapacity
      : DEFAULT_CAPACITY;

  var rawDeadline = props.getProperty("DEADLINE_IST");
  var deadlineIst =
    rawDeadline && String(rawDeadline).trim()
      ? String(rawDeadline).trim()
      : DEFAULT_DEADLINE_IST;

  var rawSheetName = props.getProperty("SHEET_NAME");
  var sheetName =
    rawSheetName && String(rawSheetName).trim()
      ? String(rawSheetName).trim()
      : DEFAULT_SHEET_NAME;

  var rawSpreadsheetId = props.getProperty("SPREADSHEET_ID");
  var spreadsheetId =
    rawSpreadsheetId && String(rawSpreadsheetId).trim()
      ? String(rawSpreadsheetId).trim()
      : "";

  var rawToken = props.getProperty("SHARED_TOKEN");
  var sharedToken =
    rawToken && String(rawToken).trim() ? String(rawToken).trim() : "";

  var rawOpen = props.getProperty("REGISTRATION_OPEN");
  var openNorm = rawOpen ? String(rawOpen).trim().toLowerCase() : "true";
  var registrationOpen =
    openNorm !== "false" &&
    openNorm !== "0" &&
    openNorm !== "no" &&
    openNorm !== "closed";

  return {
    capacity: capacity,
    deadlineIst: deadlineIst,
    sheetName: sheetName,
    spreadsheetId: spreadsheetId,
    sharedToken: sharedToken,
    registrationOpen: registrationOpen,
  };
}

function getSheet_(cfg) {
  var ss = cfg.spreadsheetId
    ? SpreadsheetApp.openById(cfg.spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      "No spreadsheet found. Bind this script to a Google Sheet or set SPREADSHEET_ID."
    );
  }

  var sheet = ss.getSheetByName(cfg.sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(cfg.sheetName);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  } else {
    var firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    var hasHeader = String(firstRow[0] || "").trim() !== "";
    if (!hasHeader) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      sheet.setFrozenRows(1);
    }
  }

  return sheet;
}

/**
 * Computes current time explicitly in Asia/Kolkata (IST) and compares against deadlineIso.
 * Does not rely on the Apps Script project's default timezone.
 */
function isPastDeadline_(now, deadlineIso) {
  var nowIstStr = Utilities.formatDate(
    now,
    TIMEZONE,
    "yyyy-MM-dd'T'HH:mm:ss'+05:30'"
  );
  var nowMs = new Date(nowIstStr).getTime();
  var deadlineMs = new Date(deadlineIso).getTime();

  if (isNaN(deadlineMs)) {
    throw new Error("Invalid DEADLINE_IST configuration: " + deadlineIso);
  }

  return nowMs > deadlineMs;
}

function countRegistered_(rows) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    var regId = String(rows[i][1] || "").trim();
    var teamName = String(rows[i][2] || "").trim();
    if (regId !== "" || teamName !== "") {
      count++;
    }
  }
  return count;
}

function getDataRows_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return [];
  }
  return sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
}

function normalizeIndianPhone_(raw) {
  if (raw === null || raw === undefined) return null;
  var cleaned = String(raw).trim().replace(/[\s()-]/g, "");
  var match = /^(?:\+91)?([6-9]\d{9})$/.exec(cleaned);
  return match ? match[1] : null;
}

function normalizeEmail_(raw) {
  if (raw === null || raw === undefined) return "";
  return String(raw).trim().toLowerCase();
}

function isValidEmail_(raw) {
  if (raw === null || raw === undefined) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(raw).trim());
}

function sanitizeCell_(val) {
  var str = String(val === null || val === undefined ? "" : val);
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function validatePayload_(payload) {
  var fieldErrors = {};

  if (!payload || typeof payload !== "object") {
    return {
      valid: false,
      message: "Invalid request payload.",
      fieldErrors: fieldErrors,
    };
  }

  var teamName = String(payload.teamName || "").trim();
  if (!teamName) {
    fieldErrors.teamName = "Team name is required.";
  } else if (teamName.length < 3 || teamName.length > 40) {
    fieldErrors.teamName = "Team name must be between 3 and 40 characters.";
  }

  var rotRaw = String(payload.rotaractor || "").trim();
  var rotNorm = rotRaw.toLowerCase();
  var isRotaractor = null;
  if (rotNorm === "yes") {
    isRotaractor = "Yes";
  } else if (rotNorm === "no") {
    isRotaractor = "No";
  } else {
    fieldErrors.isRotaractor = "Please specify Yes or No for Rotaractor.";
  }

  var rotaractClubName = "";
  if (isRotaractor === "Yes") {
    rotaractClubName = String(payload.rotaractClubName || "").trim();
    if (!rotaractClubName) {
      fieldErrors.rotaractClubName = "Rotaract club name is required.";
    } else if (rotaractClubName.length < 2 || rotaractClubName.length > 100) {
      fieldErrors.rotaractClubName =
        "Rotaract club name must be 2 to 100 characters.";
    }
  }

  var college = String(payload.college || "").trim();
  if (!college || college.length < 2 || college.length > 120) {
    fieldErrors.college = "College / Institution must be 2 to 120 characters.";
  }

  var department = String(payload.department || "").trim();
  if (!department || department.length < 2 || department.length > 100) {
    fieldErrors.department = "Department must be 2 to 100 characters.";
  }

  var yearOfStudy = String(payload.yearOfStudy || "").trim();
  if (VALID_YEARS.indexOf(yearOfStudy) === -1) {
    fieldErrors.yearOfStudy = "Please select a valid Year of Study.";
  }

  var teamSize = Number(payload.teamSize);
  if (!isFinite(teamSize) || Math.floor(teamSize) !== teamSize || teamSize < 2 || teamSize > 4) {
    fieldErrors.teamSize = "Team size must be 2, 3, or 4.";
  }

  var leaderIn = payload.leader && typeof payload.leader === "object" ? payload.leader : {};
  var leaderName = String(leaderIn.fullName || "").trim();
  var leaderPhone = normalizeIndianPhone_(leaderIn.phone);
  var leaderEmail = normalizeEmail_(leaderIn.email);

  if (!leaderName || leaderName.length < 2 || leaderName.length > 80) {
    fieldErrors["leader.fullName"] = "Team leader full name is required (2-80 chars).";
  }
  if (!leaderPhone) {
    fieldErrors["leader.phone"] =
      "Leader contact number must be a valid 10-digit Indian mobile number.";
  }
  if (!isValidEmail_(leaderEmail)) {
    fieldErrors["leader.email"] = "Leader email address is invalid.";
  }

  var membersIn = Array.isArray(payload.members) ? payload.members : [];
  if (isFinite(teamSize) && teamSize >= 2 && teamSize <= 4) {
    if (membersIn.length !== teamSize - 1) {
      fieldErrors.teamSize =
        "Team member count does not match the selected team size.";
    }
  }

  var normalizedMembers = [];
  for (var i = 0; i < membersIn.length; i++) {
    var m = membersIn[i] && typeof membersIn[i] === "object" ? membersIn[i] : {};
    var mName = String(m.fullName || "").trim();
    var mPhone = normalizeIndianPhone_(m.phone);
    var mEmail = normalizeEmail_(m.email);

    if (!mName || mName.length < 2 || mName.length > 80) {
      fieldErrors["members." + i + ".fullName"] =
        "Member " + (i + 2) + " full name is required (2-80 chars).";
    }
    if (!mPhone) {
      fieldErrors["members." + i + ".phone"] =
        "Member " + (i + 2) + " phone must be a valid 10-digit Indian mobile number.";
    }
    if (!isValidEmail_(mEmail)) {
      fieldErrors["members." + i + ".email"] =
        "Member " + (i + 2) + " email address is invalid.";
    }

    normalizedMembers.push({
      fullName: mName,
      phone: mPhone || "",
      email: mEmail,
    });
  }

  // Within-team uniqueness checks (email and phone)
  var emailMap = {};
  if (isValidEmail_(leaderEmail)) {
    emailMap[leaderEmail] = ["leader.email"];
  }
  for (var j = 0; j < normalizedMembers.length; j++) {
    var me = normalizedMembers[j].email;
    if (isValidEmail_(me)) {
      if (!emailMap[me]) emailMap[me] = [];
      emailMap[me].push("members." + j + ".email");
    }
  }
  for (var emailKey in emailMap) {
    if (Object.prototype.hasOwnProperty.call(emailMap, emailKey) && emailMap[emailKey].length > 1) {
      var dupEmailFields = emailMap[emailKey];
      for (var k = 0; k < dupEmailFields.length; k++) {
        fieldErrors[dupEmailFields[k]] =
          "Duplicate email within the team. Each member must use a unique email.";
      }
    }
  }

  var phoneMap = {};
  if (leaderPhone) {
    phoneMap[leaderPhone] = ["leader.phone"];
  }
  for (var p = 0; p < normalizedMembers.length; p++) {
    var mp = normalizedMembers[p].phone;
    if (mp) {
      if (!phoneMap[mp]) phoneMap[mp] = [];
      phoneMap[mp].push("members." + p + ".phone");
    }
  }
  for (var phoneKey in phoneMap) {
    if (Object.prototype.hasOwnProperty.call(phoneMap, phoneKey) && phoneMap[phoneKey].length > 1) {
      var dupPhoneFields = phoneMap[phoneKey];
      for (var q = 0; q < dupPhoneFields.length; q++) {
        fieldErrors[dupPhoneFields[q]] =
          "Duplicate contact number within the team. Each member must use a unique number.";
      }
    }
  }

  if (payload.consent !== true) {
    fieldErrors.consent =
      "You must confirm team member consent and information accuracy.";
  }

  var keys = Object.keys(fieldErrors);
  if (keys.length > 0) {
    return {
      valid: false,
      message: fieldErrors[keys[0]] || "Please check the highlighted fields.",
      field: keys[0],
      fieldErrors: fieldErrors,
    };
  }

  return {
    valid: true,
    normalized: {
      teamName: teamName,
      rotaractor: isRotaractor,
      rotaractClubName: rotaractClubName,
      college: college,
      department: department,
      yearOfStudy: yearOfStudy,
      teamSize: teamSize,
      leader: {
        fullName: leaderName,
        phone: leaderPhone,
        email: leaderEmail,
      },
      members: normalizedMembers,
      submissionKey: String(payload.submissionKey || "").trim().slice(0, 80),
    },
  };
}

function generateNextRegistrationId_(rows) {
  var maxNum = 0;
  for (var i = 0; i < rows.length; i++) {
    var idStr = String(rows[i][1] || "").trim();
    var match = /^SPK-(\d+)$/i.exec(idStr);
    if (match) {
      var num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  var next = maxNum + 1;
  var padded = String(next);
  while (padded.length < 4) {
    padded = "0" + padded;
  }
  return "SPK-" + padded;
}

function sendLeaderConfirmationEmail_(regId, team) {
  try {
    var subject = "Sparkon Hackathon — Registration Confirmed (" + regId + ")";
    var body = [
      "Hello " + team.leader.fullName + ",",
      "",
      "Your team's registration for Sparkon Hackathon has been received!",
      "",
      "Registration ID: " + regId,
      "Team Name: " + team.teamName,
      "Team Size: " + team.teamSize + " members",
      "Event Date: 14 December 2026",
      "Venue: Karpagam Academy of Higher Education (KAHE), Coimbatore",
      "Theme: UN Sustainable Development Goals (problem statements released on the day)",
      "",
      "Payment details will be shared with the team leader soon.",
      "",
      "Best regards,",
      "Sparkon Hackathon Team",
      "Rotaract Club of KAHE x AI Spark",
    ].join("\n");

    MailApp.sendEmail({
      to: team.leader.email,
      subject: subject,
      body: body,
    });
  } catch (err) {
    // Email failures (including daily MailApp quota limits) must never fail registration.
    Logger.log("MailApp send error: " + err);
  }
}

/**
 * Public status endpoint — exposes counts and open/closed status ONLY (no personal data).
 */
function doGet() {
  try {
    var cfg = getConfig_();
    var sheet = getSheet_(cfg);
    var rows = getDataRows_(sheet);
    var registered = countRegistered_(rows);
    var spotsLeft = Math.max(0, cfg.capacity - registered);
    var pastDeadline = isPastDeadline_(new Date(), cfg.deadlineIst);

    var reason = "OPEN";
    var open = true;
    if (!cfg.registrationOpen || pastDeadline) {
      reason = "CLOSED";
      open = false;
    } else if (registered >= cfg.capacity) {
      reason = "FULL";
      open = false;
    }

    return jsonResponse_({
      ok: true,
      registered: registered,
      capacity: cfg.capacity,
      spotsLeft: spotsLeft,
      open: open,
      reason: reason,
      deadlineIst: cfg.deadlineIst,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      message: "Could not load registration status: " + err.message,
    });
  }
}

/**
 * Registration submission endpoint — validates, locks, checks idempotency/deadline/capacity/duplicates,
 * appends row, and triggers best-effort leader confirmation email.
 */
function doPost(e) {
  var cfg;
  try {
    cfg = getConfig_();
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "CONFIG_ERROR",
      message: "Server configuration error.",
    });
  }

  var payload;
  try {
    var rawContents = e && e.postData && e.postData.contents ? e.postData.contents : "";
    payload = JSON.parse(rawContents);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "INVALID_JSON",
      message: "Invalid request format.",
    });
  }

  // Shared token verification (fail closed if Script Property is not configured)
  var providedToken = String((payload && payload.token) || "").trim();
  if (!cfg.sharedToken || providedToken !== cfg.sharedToken) {
    return jsonResponse_({
      ok: false,
      code: "UNAUTHORIZED",
      message: "Unauthorized submission.",
    });
  }

  // Honeypot trap — silently drop without writing or emailing
  if (payload && String(payload.honeypot || "").trim() !== "") {
    return jsonResponse_({
      ok: true,
      registrationId: "",
      message: "Submission received.",
    });
  }

  // Minimum page-dwell check (~3 seconds)
  var elapsedMs = Number(payload && payload.elapsedMs);
  if (!isFinite(elapsedMs) || elapsedMs < MIN_ELAPSED_MS) {
    return jsonResponse_({
      ok: false,
      code: "TOO_FAST",
      message: "Please take a moment to review your details before submitting.",
    });
  }

  // Full server-side validation before taking the script lock
  var validation = validatePayload_(payload);
  if (!validation.valid) {
    return jsonResponse_({
      ok: false,
      code: "VALIDATION_ERROR",
      field: validation.field,
      fieldErrors: validation.fieldErrors,
      message: validation.message,
    });
  }

  var team = validation.normalized;
  var lock = LockService.getScriptLock();

  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "BUSY",
      message: "Server is busy processing other registrations. Please retry in a few seconds.",
    });
  }

  var regId = "";
  var newRegisteredCount = 0;

  try {
    var now = new Date();
    var sheet = getSheet_(cfg);
    var rows = getDataRows_(sheet);
    var registered = countRegistered_(rows);

    // 1. Idempotent retry check FIRST so network retries of an already-saved
    // submission always succeed cleanly instead of failing as a duplicate or FULL.
    if (team.submissionKey) {
      var idempotencyMarker = "idempotency:" + team.submissionKey;
      for (var i = 0; i < rows.length; i++) {
        var rowNotes = String(rows[i][23] || "");
        if (rowNotes.indexOf(idempotencyMarker) !== -1) {
          var existingId = String(rows[i][1] || "").trim();
          var existingTeam = String(rows[i][2] || "").trim();
          return jsonResponse_({
            ok: true,
            deduped: true,
            registrationId: existingId,
            teamName: existingTeam,
            registered: registered,
            capacity: cfg.capacity,
            spotsLeft: Math.max(0, cfg.capacity - registered),
            message: "Registration already confirmed (" + existingId + ").",
          });
        }
      }
    }

    // 2. Manual close or deadline check in Asia/Kolkata
    if (!cfg.registrationOpen) {
      return jsonResponse_({
        ok: false,
        code: "CLOSED",
        registered: registered,
        capacity: cfg.capacity,
        spotsLeft: Math.max(0, cfg.capacity - registered),
        message: "Registrations are currently closed.",
      });
    }

    if (isPastDeadline_(now, cfg.deadlineIst)) {
      return jsonResponse_({
        ok: false,
        code: "CLOSED",
        registered: registered,
        capacity: cfg.capacity,
        spotsLeft: Math.max(0, cfg.capacity - registered),
        message: "Registrations closed on 12 December 2026 at 11:59 PM IST.",
      });
    }

    // 3. Capacity check
    if (registered >= cfg.capacity) {
      return jsonResponse_({
        ok: false,
        code: "FULL",
        registered: registered,
        capacity: cfg.capacity,
        spotsLeft: 0,
        message: "Registrations are full (" + cfg.capacity + " / " + cfg.capacity + " teams).",
      });
    }

    // 4. Duplicate team name & leader email checks (case-insensitive, trimmed)
    var targetTeamLower = team.teamName.toLowerCase();
    var targetLeaderEmail = team.leader.email;

    for (var r = 0; r < rows.length; r++) {
      var existingTeamLower = String(rows[r][2] || "").trim().toLowerCase();
      if (existingTeamLower && existingTeamLower === targetTeamLower) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_TEAM",
          field: "teamName",
          message:
            'Team name "' + team.teamName + '" is already registered. Please choose another.',
        });
      }

      var existingEmailLower = String(rows[r][11] || "").trim().toLowerCase();
      if (existingEmailLower && existingEmailLower === targetLeaderEmail) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_EMAIL",
          field: "leader.email",
          message:
            "This team leader email is already registered for Sparkon.",
        });
      }
    }

    // 5. Generate sequential registration ID inside the lock
    regId = generateNextRegistrationId_(rows);
    var timestampIst = Utilities.formatDate(
      now,
      TIMEZONE,
      "yyyy-MM-dd HH:mm:ss 'IST'"
    );

    var m2 = team.members[0] || { fullName: "", phone: "", email: "" };
    var m3 = team.members[1] || { fullName: "", phone: "", email: "" };
    var m4 = team.members[2] || { fullName: "", phone: "", email: "" };

    var rowValues = [
      timestampIst,
      regId,
      sanitizeCell_(team.teamName),
      team.rotaractor,
      sanitizeCell_(team.rotaractClubName),
      sanitizeCell_(team.college),
      sanitizeCell_(team.department),
      team.yearOfStudy,
      team.teamSize,
      sanitizeCell_(team.leader.fullName),
      team.leader.phone,
      team.leader.email,
      sanitizeCell_(m2.fullName),
      m2.phone,
      m2.email,
      sanitizeCell_(m3.fullName),
      m3.phone,
      m3.email,
      sanitizeCell_(m4.fullName),
      m4.phone,
      m4.email,
      "Pending",
      "",
      team.submissionKey ? "idempotency:" + team.submissionKey : "",
    ];

    var nextRowIndex = sheet.getLastRow() + 1;
    var rowRange = sheet.getRange(nextRowIndex, 1, 1, HEADERS.length);
    rowRange.setNumberFormat("@");
    rowRange.setValues([rowValues]);
    SpreadsheetApp.flush();

    newRegisteredCount = registered + 1;
  } finally {
    lock.releaseLock();
  }

  // Send plain-text confirmation email outside lock; failures never fail registration
  sendLeaderConfirmationEmail_(regId, team);

  return jsonResponse_({
    ok: true,
    registrationId: regId,
    teamName: team.teamName,
    registered: newRegisteredCount,
    capacity: cfg.capacity,
    spotsLeft: Math.max(0, cfg.capacity - newRegisteredCount),
    message: "Team registered successfully!",
  });
}
