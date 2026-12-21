/**
 * SPARKON 2K26 — Google Apps Script Common Registration Backend (Rulebook v1.1)
 *
 * Event: SPARKON 2K26 (Two-Day Inter-College Events & Project Expo)
 * Dates: December 21 & 22, 2026 | Venue: KAHE, Coimbatore
 * Organisers: Rotaract Club of KAHE x AI Spark Club x Department of AI & DS
 * Deadline: 19 December 2026, 23:59:59 IST (Asia/Kolkata)
 * Fee: Rs. 100 per person (computed server-side from team size, 1 to 5 members)
 *
 * Rule: The Day-2 Project Expo counts as an event alongside the 6 Day-1 competitions.
 * Each participant can register for ONLY ONE of the 7 events.
 *
 * Modes:
 *  - PAYMENT_REQUIRED = false (default): Accepts registrations immediately as "Awaiting Payment"
 *    OR accepts complete payment proof. Later, teams submit proof via action="confirm_payment".
 *  - PAYMENT_REQUIRED = true: Requires Transaction ID + JPG/PNG screenshot at registration.
 *
 * Deployment:
 *  - Paste into script.google.com bound to your Google Sheet (or set SPREADSHEET_ID Script Property)
 *  - Set Script Property SHARED_TOKEN (required)
 *  - Optional Script Properties: PAYMENT_FOLDER_ID, PAYMENT_REQUIRED ("false" | "true")
 *  - Deploy as Web App: Execute as "Me", Who has access "Anyone"
 */

var DEFAULT_CAPACITY = 200;
var DEFAULT_ESPORTS_CAPACITY = 30;
var CLOSED_EVENTS = { esports: true, "reel-making": true, hackathon: true };
var DEFAULT_DEADLINE_IST = "";
var DEFAULT_SHEET_NAME = "Registrations";
var DEFAULT_PAYMENT_FOLDER_NAME = "SPARKON_2K26_Payment_Proofs";
var WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/JKOzyfNJech3YB8Zh51tOt?s=qt&p=a&iam=2";
var FEE_PER_PERSON_INR = 100;
var MAX_PAYMENT_BASE64_LEN = 2200000;
var MIN_ELAPSED_MS = 3000;
var TIMEZONE = "Asia/Kolkata";
var LOCK_TIMEOUT_MS = 15000;

var HEADERS = [
  "Timestamp (IST)",
  "Registration ID",
  "Event Category",
  "Event Name",
  "Expo Project Title",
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
  "Member 5 Name",
  "Member 5 Phone",
  "Member 5 Email",
  "Amount (INR)",
  "Payment Status",
  "Payment Reference",
  "Payment Proof",
  "Notes",
];

var EVENT_RULES = {
  datathon: {
    title: "Datathon",
    category: "Day 1 — Technical",
    sheetTab: "Datathon",
    min: 2,
    max: 2,
    feePerPerson: 100,
  },
  "ai-quiz": {
    title: "AI Quiz (AIQ)",
    category: "Day 1 — Technical",
    sheetTab: "AI Quiz",
    min: 1,
    max: 1,
    feePerPerson: 100,
  },
  hackathon: {
    title: "Hackathon",
    category: "Day 1 — Technical",
    sheetTab: "Hackathon",
    min: 2,
    max: 4,
    feePerPerson: 100,
  },
  esports: {
    title: "E-Sports: Free Fire MAX",
    category: "Day 1 — Non-Technical",
    sheetTab: "E-Sports",
    min: 4,
    max: 4,
    feePerPerson: 50,
  },
  "reel-making": {
    title: "Video Creation — Reel-Making",
    category: "Day 1 — Non-Technical",
    sheetTab: "Reel-Making",
    min: 1,
    max: 2,
    feePerPerson: 100,
  },
  debate: {
    title: "Debate Competition",
    category: "Day 1 — Non-Technical",
    sheetTab: "Debate",
    min: 1,
    max: 1,
    feePerPerson: 100,
  },
  expo: {
    title: "Project Expo",
    category: "Day 2 — Expo",
    sheetTab: "Student Expo",
    min: 1,
    max: 5,
    feePerPerson: 100,
  },
};

var VALID_YEARS = ["1st", "2nd", "3rd", "4th", "Other"];

function getConfig_() {
  var props = PropertiesService.getScriptProperties();

  var rawCapacity = props.getProperty("CAPACITY");
  var parsedCapacity = parseInt(rawCapacity, 10);
  var capacity =
    !isNaN(parsedCapacity) && parsedCapacity > 0
      ? parsedCapacity
      : DEFAULT_CAPACITY;

  var rawEsportsCap = props.getProperty("ESPORTS_CAPACITY");
  var parsedEsportsCap = parseInt(rawEsportsCap, 10);
  var esportsCapacity =
    !isNaN(parsedEsportsCap) && parsedEsportsCap > 0
      ? parsedEsportsCap
      : DEFAULT_ESPORTS_CAPACITY;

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

  var rawFolderId = props.getProperty("PAYMENT_FOLDER_ID");
  var paymentFolderId =
    rawFolderId && String(rawFolderId).trim()
      ? String(rawFolderId).trim()
      : "";

  var rawPayReq = props.getProperty("PAYMENT_REQUIRED");
  var payReqNorm = rawPayReq ? String(rawPayReq).trim().toLowerCase() : "false";
  var paymentRequired =
    payReqNorm === "true" || payReqNorm === "1" || payReqNorm === "yes";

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

  var rawHostPin = props.getProperty("HOST_PIN");
  var hostPin =
    rawHostPin && String(rawHostPin).trim() ? String(rawHostPin).trim() : "";

  return {
    capacity: capacity,
    esportsCapacity: esportsCapacity,
    deadlineIst: deadlineIst,
    sheetName: sheetName,
    spreadsheetId: spreadsheetId,
    paymentFolderId: paymentFolderId,
    paymentRequired: paymentRequired,
    sharedToken: sharedToken,
    registrationOpen: registrationOpen,
    hostPin: hostPin,
  };
}

function getSpreadsheet_(cfg) {
  var ss = cfg.spreadsheetId
    ? SpreadsheetApp.openById(cfg.spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      "No spreadsheet found. Bind this script to a Google Sheet or set SPREADSHEET_ID."
    );
  }
  return ss;
}

function getOrInitTab_(ss, tabName) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }

  var lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  } else {
    var firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
    var col3Header = String(firstRow[2] || "").trim();
    var col31Header = String(firstRow[30] || "").trim();
    if (
      String(firstRow[0] || "").trim() === "" ||
      (lastRow === 1 &&
        (col3Header !== "Event Category" || col31Header !== "Payment Proof"))
    ) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      sheet.setFrozenRows(1);
    }
  }

  return sheet;
}

function getSheet_(cfg) {
  var ss = getSpreadsheet_(cfg);
  return getOrInitTab_(ss, cfg.sheetName);
}

function appendRowAsText_(sheet, rowValues) {
  var nextRowIndex = sheet.getLastRow() + 1;
  var rowRange = sheet.getRange(nextRowIndex, 1, 1, HEADERS.length);
  rowRange.setNumberFormat("@");
  rowRange.setValues([rowValues]);
}

function findEventTabByTitle_(eventName) {
  var target = String(eventName || "").trim().toLowerCase();
  for (var key in EVENT_RULES) {
    if (
      Object.prototype.hasOwnProperty.call(EVENT_RULES, key) &&
      EVENT_RULES[key].title.toLowerCase() === target
    ) {
      return EVENT_RULES[key].sheetTab;
    }
  }
  return "";
}

/**
 * Computes current time explicitly in Asia/Kolkata (IST) and compares against deadlineIso.
 */
function isPastDeadline_(now, deadlineIso) {
  if (!deadlineIso || !String(deadlineIso).trim()) {
    return false;
  }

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
    var leaderEmail = String(rows[i][14] || "").trim();
    if (regId !== "" || leaderEmail !== "") {
      count++;
    }
  }
  return count;
}

function isRowForEvent_(row, eventId) {
  var regId = String(row[1] || "").trim();
  var leaderEmail = String(row[14] || "").trim();
  if (regId === "" && leaderEmail === "") {
    return false;
  }

  var rowEvent = String(row[3] || "").trim().toLowerCase();
  if (eventId === "esports") {
    return (
      rowEvent === "e-sports: free fire max" ||
      rowEvent === "e-sports" ||
      rowEvent.indexOf("free fire") !== -1
    );
  }

  if (Object.prototype.hasOwnProperty.call(EVENT_RULES, eventId)) {
    return rowEvent === EVENT_RULES[eventId].title.toLowerCase();
  }
  return false;
}

function countEventRegistered_(rows, eventId) {
  var count = 0;
  for (var i = 0; i < rows.length; i++) {
    if (isRowForEvent_(rows[i], eventId)) {
      count++;
    }
  }
  return count;
}

function getEventLimit_(eventId, cfg) {
  if (eventId === "esports") {
    return cfg.esportsCapacity;
  }
  return 0;
}

function getFullEvents_(rows, cfg) {
  var full = [];
  for (var key in CLOSED_EVENTS) {
    if (
      Object.prototype.hasOwnProperty.call(CLOSED_EVENTS, key) &&
      CLOSED_EVENTS[key]
    ) {
      full.push(key);
    }
  }
  if (
    full.indexOf("esports") === -1 &&
    countEventRegistered_(rows, "esports") >= cfg.esportsCapacity
  ) {
    full.push("esports");
  }
  return full;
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

function isValidImageSignature_(base64Str, mimeType) {
  try {
    var bytes = Utilities.base64Decode(base64Str);
    if (!bytes || bytes.length < 8) return false;
    if (mimeType === "image/png") {
      return (
        (bytes[0] & 0xff) === 0x89 &&
        (bytes[1] & 0xff) === 0x50 &&
        (bytes[2] & 0xff) === 0x4e &&
        (bytes[3] & 0xff) === 0x47 &&
        (bytes[4] & 0xff) === 0x0d &&
        (bytes[5] & 0xff) === 0x0a &&
        (bytes[6] & 0xff) === 0x1a &&
        (bytes[7] & 0xff) === 0x0a
      );
    }
    if (mimeType === "image/jpeg") {
      return (
        (bytes[0] & 0xff) === 0xff &&
        (bytes[1] & 0xff) === 0xd8 &&
        (bytes[2] & 0xff) === 0xff
      );
    }
    return false;
  } catch (err) {
    return false;
  }
}

function validatePaymentFields_(payload, fieldErrors) {
  var transactionId = String((payload && payload.transactionId) || "")
    .trim()
    .replace(/\s+/g, "");
  if (!transactionId) {
    fieldErrors.transactionId = "Transaction ID / UTR number is required.";
  } else if (!/^[A-Za-z0-9\-_/]{6,64}$/.test(transactionId)) {
    fieldErrors.transactionId =
      "Enter a valid Transaction ID (6-64 letters, numbers, -, _, or /).";
  }

  var proofIn =
    payload && payload.paymentProof && typeof payload.paymentProof === "object"
      ? payload.paymentProof
      : null;
  var proofMime = proofIn
    ? String(proofIn.mimeType || "").trim().toLowerCase()
    : "";
  var proofBase64 = proofIn
    ? String(proofIn.base64 || "").replace(/\s+/g, "")
    : "";
  var proofFileName = proofIn ? String(proofIn.fileName || "").trim() : "";

  if (!proofBase64) {
    fieldErrors.paymentProof =
      "Please upload your payment screenshot (JPG or PNG).";
  } else if (proofMime !== "image/jpeg" && proofMime !== "image/png") {
    fieldErrors.paymentProof = "Only JPG or PNG screenshots are allowed.";
  } else if (proofBase64.length > MAX_PAYMENT_BASE64_LEN) {
    fieldErrors.paymentProof =
      "Payment screenshot is too large. Please upload a smaller JPG or PNG.";
  } else if (!/^[A-Za-z0-9+/]+={0,2}$/.test(proofBase64)) {
    fieldErrors.paymentProof = "Invalid payment screenshot encoding.";
  } else if (!isValidImageSignature_(proofBase64, proofMime)) {
    fieldErrors.paymentProof = "Uploaded file is not a valid JPG or PNG image.";
  }

  return {
    transactionId: transactionId,
    paymentProof: {
      fileName: proofFileName || "payment_proof",
      mimeType: proofMime,
      base64: proofBase64,
    },
  };
}

function validatePayload_(payload, paymentRequired) {
  var fieldErrors = {};

  if (!payload || typeof payload !== "object") {
    return {
      valid: false,
      message: "Invalid request payload.",
      fieldErrors: fieldErrors,
    };
  }

  var eventId = String(payload.eventId || "").trim().toLowerCase();
  var eventRule = Object.prototype.hasOwnProperty.call(EVENT_RULES, eventId)
    ? EVENT_RULES[eventId]
    : null;

  if (!eventRule) {
    fieldErrors.eventId =
      "Please select one valid event (either a Day 1 competition or the Day 2 Expo).";
  }

  var isExpo = eventId === "expo";
  var expoProjectTitle = "";
  if (isExpo) {
    expoProjectTitle = String(payload.expoProjectTitle || "").trim();
    if (!expoProjectTitle) {
      fieldErrors.expoProjectTitle =
        "Expo project / working model title is required.";
    } else if (expoProjectTitle.length < 3 || expoProjectTitle.length > 100) {
      fieldErrors.expoProjectTitle =
        "Project title must be between 3 and 100 characters.";
    }
  }

  var minAllowed = eventRule ? eventRule.min : 1;
  var maxAllowed = eventRule ? eventRule.max : 5;

  var teamSize = Number(payload.teamSize);
  if (
    !isFinite(teamSize) ||
    Math.floor(teamSize) !== teamSize ||
    teamSize < minAllowed ||
    teamSize > maxAllowed
  ) {
    fieldErrors.teamSize =
      minAllowed === maxAllowed
        ? "This event requires " +
          minAllowed +
          (minAllowed === 1 ? " participant (Solo)." : " members.")
        : "This event allows " +
          minAllowed +
          " to " +
          maxAllowed +
          " participants.";
  }

  var leaderIn =
    payload.leader && typeof payload.leader === "object" ? payload.leader : {};
  var leaderName = String(leaderIn.fullName || "").trim();
  var leaderPhone = normalizeIndianPhone_(leaderIn.phone);
  var leaderEmail = normalizeEmail_(leaderIn.email);

  if (!leaderName || leaderName.length < 2 || leaderName.length > 80) {
    fieldErrors["leader.fullName"] = "Full name is required (2-80 chars).";
  }
  if (!leaderPhone) {
    fieldErrors["leader.phone"] =
      "Contact number must be a valid 10-digit Indian mobile number.";
  }
  if (!isValidEmail_(leaderEmail)) {
    fieldErrors["leader.email"] = "Email address is invalid.";
  }

  var teamName = String(payload.teamName || "").trim();
  if (isFinite(teamSize) && teamSize >= 2) {
    if (!teamName) {
      fieldErrors.teamName = "Team name is required for teams of 2 or more.";
    } else if (teamName.length < 3 || teamName.length > 40) {
      fieldErrors.teamName = "Team name must be between 3 and 40 characters.";
    }
  } else {
    if (teamName.length > 0 && (teamName.length < 3 || teamName.length > 40)) {
      fieldErrors.teamName = "Team / alias name must be 3 to 40 characters.";
    }
    if (!teamName && leaderName) {
      teamName = "Solo — " + leaderName;
    }
  }

  var rotNorm = String(payload.rotaractor || "").trim().toLowerCase();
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

  var membersIn = Array.isArray(payload.members) ? payload.members : [];
  if (
    isFinite(teamSize) &&
    teamSize >= minAllowed &&
    teamSize <= maxAllowed &&
    membersIn.length !== teamSize - 1
  ) {
    fieldErrors.teamSize =
      "Team member count does not match the selected number of participants.";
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
        "Member " +
        (i + 2) +
        " phone must be a valid 10-digit Indian mobile number.";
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
    if (
      Object.prototype.hasOwnProperty.call(emailMap, emailKey) &&
      emailMap[emailKey].length > 1
    ) {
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
    if (
      Object.prototype.hasOwnProperty.call(phoneMap, phoneKey) &&
      phoneMap[phoneKey].length > 1
    ) {
      var dupPhoneFields = phoneMap[phoneKey];
      for (var q = 0; q < dupPhoneFields.length; q++) {
        fieldErrors[dupPhoneFields[q]] =
          "Duplicate contact number within the team. Each member must use a unique number.";
      }
    }
  }

  var rawTxnCheck = String(payload.transactionId || "").trim();
  var rawProofBase64Check =
    payload.paymentProof && typeof payload.paymentProof === "object"
      ? String(payload.paymentProof.base64 || "").trim()
      : "";
  var hasAnyPayment = Boolean(rawTxnCheck || rawProofBase64Check);

  var paymentStatus = "Awaiting Payment";
  var transactionId = "";
  var paymentProof = null;

  if (paymentRequired || hasAnyPayment) {
    var parsedPayment = validatePaymentFields_(payload, fieldErrors);
    transactionId = parsedPayment.transactionId;
    paymentProof = parsedPayment.paymentProof;
    paymentStatus = "Pending Verification";
  }

  if (payload.consent !== true) {
    fieldErrors.consent =
      "You must confirm participant agreement and information accuracy.";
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

  var feePerPerson = eventRule && eventRule.feePerPerson ? eventRule.feePerPerson : FEE_PER_PERSON_INR;
  var amountInr = teamSize * feePerPerson;

  return {
    valid: true,
    normalized: {
      eventId: eventId,
      eventName: eventRule.title,
      eventCategory: eventRule.category,
      eventSheetTab: eventRule.sheetTab,
      expoProjectTitle: expoProjectTitle,
      teamName: teamName,
      rotaractor: isRotaractor,
      rotaractClubName: rotaractClubName,
      college: college,
      department: department,
      yearOfStudy: yearOfStudy,
      teamSize: teamSize,
      feePerPerson: feePerPerson,
      amountInr: amountInr,
      paymentStatus: paymentStatus,
      transactionId: transactionId,
      paymentProof: paymentProof,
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

function authorizeDrive() {
  var cfg = getConfig_();
  var folder = getOrCreatePaymentFolder_(cfg);
  Logger.log(
    "Drive access OK! Folder: " + folder.getName() + " (" + folder.getUrl() + ")"
  );
}

function getOrCreatePaymentFolder_(cfg) {
  if (cfg.paymentFolderId) {
    return DriveApp.getFolderById(cfg.paymentFolderId);
  }
  var iter = DriveApp.getFoldersByName(DEFAULT_PAYMENT_FOLDER_NAME);
  if (iter.hasNext()) {
    return iter.next();
  }
  return DriveApp.createFolder(DEFAULT_PAYMENT_FOLDER_NAME);
}

function savePaymentProofToDrive_(cfg, regId, team) {
  var folder = getOrCreatePaymentFolder_(cfg);
  var bytes = Utilities.base64Decode(team.paymentProof.base64);
  var ext = team.paymentProof.mimeType === "image/png" ? ".png" : ".jpg";
  var teamSlug = String(team.teamName || "team")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);
  var txnSlug = String(team.transactionId || "txn")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 28);
  var fileName =
    regId +
    "_" +
    (teamSlug || "participant") +
    "_" +
    (txnSlug || "proof") +
    ext;

  var blob = Utilities.newBlob(bytes, team.paymentProof.mimeType, fileName);
  var file = folder.createFile(blob);
  return file.getUrl();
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
    var subject = "SPARKON 2K26 — Registration Confirmed (" + regId + ")";
    var lines = [
      "Hello " + team.leader.fullName + ",",
      "",
      "Your registration for SPARKON 2K26 has been recorded!",
      "",
      "Registration ID: " + regId,
      "Event: " + team.eventName + " (" + team.eventCategory + ")",
    ];
    if (team.eventId === "expo" && team.expoProjectTitle) {
      lines.push("Expo Project Title: " + team.expoProjectTitle);
    }
    lines.push(
      "Entry / Team Name: " + team.teamName,
      "Participants: " + team.teamSize,
      "Registration Fee: Rs. " +
        team.amountInr +
        " (Rs. " +
        (team.feePerPerson || FEE_PER_PERSON_INR) +
        " per person)"
    );
    if (team.transactionId) {
      lines.push(
        "Transaction ID: " + team.transactionId,
        "Payment Status: Pending Verification"
      );
    } else {
      lines.push(
        "Payment Status: Awaiting Payment",
        "",
        "We will share the payment link via email and WhatsApp shortly so you can confirm your payment."
      );
    }
    lines.push(
      "",
      "Join Official WhatsApp Group (for payment link, schedules & updates):",
      WHATSAPP_GROUP_URL,
      "",
      "Dates: December 21 & 22, 2026 (Reporting 8:30–9:00 AM with College ID)",
      "Venue: Karpagam Academy of Higher Education (KAHE), Coimbatore",
      "Coordinators: Rtr. Sajad (69007 04801) • Rtr. Deepak (88386 67523)",
      "",
      "Best regards,",
      "SPARKON 2K26 Team",
      "Rotaract Club of KAHE x AI Spark Club x Department of AI & DS"
    );

    MailApp.sendEmail({
      to: team.leader.email,
      subject: subject,
      body: lines.join("\n"),
    });
  } catch (err) {
    Logger.log("MailApp send error: " + err);
  }
}

function sendPaymentProofEmail_(
  regId,
  leaderEmail,
  leaderName,
  teamName,
  eventName,
  amountInr,
  transactionId
) {
  try {
    var subject = "SPARKON 2K26 — Payment Proof Received (" + regId + ")";
    var body = [
      "Hello " + (leaderName || "Participant") + ",",
      "",
      "We have received your payment proof for SPARKON 2K26!",
      "",
      "Registration ID: " + regId,
      "Event: " + eventName,
      "Entry / Team Name: " + teamName,
      "Amount: Rs. " + amountInr,
      "Transaction ID: " + transactionId,
      "Status: Pending Verification",
      "",
      "See you on December 21 & 22 at KAHE, Coimbatore (Reporting 8:30–9:00 AM with College ID)!",
      "",
      "Best regards,",
      "SPARKON 2K26 Team",
    ].join("\n");

    MailApp.sendEmail({
      to: leaderEmail,
      subject: subject,
      body: body,
    });
  } catch (err) {
    Logger.log("MailApp confirm_payment email error: " + err);
  }
}

function handleConfirmPayment_(cfg, payload) {
  var fieldErrors = {};

  var registrationId = String((payload && payload.registrationId) || "")
    .trim()
    .toUpperCase();
  if (!registrationId) {
    fieldErrors.registrationId =
      "Registration ID is required (e.g. SPK-0001).";
  } else if (!/^SPK-\d{4,}$/i.test(registrationId)) {
    fieldErrors.registrationId =
      "Enter a valid Registration ID like SPK-0001.";
  }

  var leaderEmail = normalizeEmail_(payload && payload.leaderEmail);
  if (!leaderEmail || !isValidEmail_(leaderEmail)) {
    fieldErrors.leaderEmail = "Please enter the registered email address.";
  }

  var parsedPayment = validatePaymentFields_(payload, fieldErrors);

  var keys = Object.keys(fieldErrors);
  if (keys.length > 0) {
    return jsonResponse_({
      ok: false,
      code: "VALIDATION_ERROR",
      field: keys[0],
      fieldErrors: fieldErrors,
      message: fieldErrors[keys[0]] || "Please check the highlighted fields.",
    });
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "BUSY",
      message: "Server is busy. Please retry in a few seconds.",
    });
  }

  var canonicalId = "";
  var teamName = "";
  var eventName = "";
  var leaderName = "";
  var amountInr = FEE_PER_PERSON_INR;

  try {
    var ss = getSpreadsheet_(cfg);
    var sheet = getOrInitTab_(ss, cfg.sheetName);
    var rows = getDataRows_(sheet);

    var matchIdx = -1;
    var targetTxnLower = parsedPayment.transactionId.toLowerCase();

    for (var r = 0; r < rows.length; r++) {
      var rId = String(rows[r][1] || "").trim().toUpperCase();
      var rEmail = normalizeEmail_(rows[r][14]);
      if (rId === registrationId && rEmail === leaderEmail) {
        matchIdx = r;
        break;
      }
    }

    if (matchIdx === -1) {
      return jsonResponse_({
        ok: false,
        code: "NOT_FOUND",
        field: "registrationId",
        message:
          "No registration matched that Registration ID and Email. Please check your confirmation details.",
      });
    }

    var matchedRow = rows[matchIdx];
    canonicalId = String(matchedRow[1] || "").trim().toUpperCase();
    eventName = String(matchedRow[3] || "").trim();
    teamName = String(matchedRow[5] || "").trim();
    leaderName = String(matchedRow[12] || "").trim();
    amountInr =
      Number(matchedRow[27]) ||
      (Number(matchedRow[11]) || 1) * FEE_PER_PERSON_INR;

    var existingStatus = String(matchedRow[28] || "").trim();
    var existingTxn = String(matchedRow[29] || "")
      .replace(/^'/, "")
      .trim();

    if (existingTxn && existingTxn.toLowerCase() === targetTxnLower) {
      return jsonResponse_({
        ok: true,
        deduped: true,
        registrationId: canonicalId,
        teamName: teamName,
        eventName: eventName,
        amountInr: amountInr,
        transactionId: existingTxn,
        paymentStatus: existingStatus || "Pending Verification",
        message: "Payment proof is already recorded for " + canonicalId + ".",
      });
    }

    var statusLower = existingStatus.toLowerCase();
    if (
      existingTxn !== "" ||
      statusLower === "verified" ||
      statusLower === "payment verified" ||
      statusLower === "pending verification"
    ) {
      return jsonResponse_({
        ok: false,
        code: "ALREADY_SUBMITTED",
        message:
          "Payment proof has already been submitted for " +
          canonicalId +
          ". Contact the organisers if you need a correction.",
      });
    }

    for (var t = 0; t < rows.length; t++) {
      var rowTxnLower = String(rows[t][29] || "")
        .replace(/^'/, "")
        .trim()
        .toLowerCase();
      if (rowTxnLower && rowTxnLower === targetTxnLower) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_TRANSACTION",
          field: "transactionId",
          message:
            "This Transaction ID has already been used for another registration.",
        });
      }
    }

    var proofUrl = "";
    try {
      proofUrl = savePaymentProofToDrive_(cfg, canonicalId, {
        teamName: teamName,
        transactionId: parsedPayment.transactionId,
        paymentProof: parsedPayment.paymentProof,
      });
    } catch (uploadErr) {
      Logger.log("Drive upload error (confirm_payment): " + uploadErr);
      var errDetail =
        uploadErr && uploadErr.message ? uploadErr.message : String(uploadErr);
      return jsonResponse_({
        ok: false,
        code: "UPLOAD_ERROR",
        message:
          "Could not save payment screenshot (" + errDetail + "). Please retry.",
      });
    }

    var paymentUpdate = [
      "Pending Verification",
      sanitizeCell_(parsedPayment.transactionId),
      proofUrl,
    ];

    var masterRange = sheet.getRange(matchIdx + 2, 29, 1, 3);
    masterRange.setNumberFormat("@");
    masterRange.setValues([paymentUpdate]);

    // Mirror update into the matching event-wise tab if present
    var eventTab = findEventTabByTitle_(eventName);
    if (eventTab && eventTab !== cfg.sheetName) {
      var eventSheet = ss.getSheetByName(eventTab);
      if (eventSheet) {
        var eventRows = getDataRows_(eventSheet);
        for (var er = 0; er < eventRows.length; er++) {
          if (
            String(eventRows[er][1] || "").trim().toUpperCase() === canonicalId
          ) {
            var evRange = eventSheet.getRange(er + 2, 29, 1, 3);
            evRange.setNumberFormat("@");
            evRange.setValues([paymentUpdate]);
            break;
          }
        }
      }
    }

    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  sendPaymentProofEmail_(
    canonicalId,
    leaderEmail,
    leaderName,
    teamName,
    eventName,
    amountInr,
    parsedPayment.transactionId
  );

  return jsonResponse_({
    ok: true,
    registrationId: canonicalId,
    teamName: teamName,
    eventName: eventName,
    amountInr: amountInr,
    transactionId: parsedPayment.transactionId,
    paymentStatus: "Pending Verification",
    message: "Payment proof submitted successfully!",
  });
}

function verifyHostPin_(cfg, payload) {
  if (!cfg.hostPin) {
    return jsonResponse_({
      ok: false,
      code: "HOST_PIN_NOT_SET",
      message: "HOST_PIN is not set in Google Apps Script Properties.",
    });
  }
  var providedPin = String((payload && payload.hostPin) || "").trim();
  if (providedPin !== cfg.hostPin) {
    return jsonResponse_({
      ok: false,
      code: "INVALID_PIN",
      message: "Invalid Host PIN.",
    });
  }
  return null;
}

function handleHostList_(cfg, payload) {
  var pinError = verifyHostPin_(cfg, payload);
  if (pinError) return pinError;

  try {
    var ss = getSpreadsheet_(cfg);
    var sheet = getOrInitTab_(ss, cfg.sheetName);
    var rows = getDataRows_(sheet);
    var teams = [];

    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var regId = String(row[1] || "").trim().toUpperCase();
      if (!regId) continue;

      var memberCols = [15, 18, 21, 24];
      var members = [];
      for (var m = 0; m < memberCols.length; m++) {
        var mName = String(row[memberCols[m]] || "").trim();
        if (mName) members.push(mName);
      }

      var teamSize = Number(row[11]) || 1;
      var amountInr = Number(row[27]) || teamSize * FEE_PER_PERSON_INR;

      teams.push({
        registrationId: regId,
        eventCategory: String(row[2] || "").trim(),
        eventName: String(row[3] || "").trim(),
        expoProjectTitle: String(row[4] || "").trim(),
        teamName: String(row[5] || "").trim(),
        college: String(row[8] || "").trim(),
        department: String(row[9] || "").trim(),
        year: String(row[10] || "").trim(),
        teamSize: teamSize,
        leaderName: String(row[12] || "").trim(),
        leaderPhone: String(row[13] || "").replace(/^'/, "").trim(),
        leaderEmail: String(row[14] || "").trim(),
        members: members,
        amountInr: amountInr,
        paymentStatus: String(row[28] || "").trim() || "Awaiting Payment",
        paymentRef: String(row[29] || "").replace(/^'/, "").trim(),
        paymentProofUrl: String(row[30] || "").trim(),
        notes: String(row[31] || "").trim(),
      });
    }

    return jsonResponse_({
      ok: true,
      syncedAtIst: Utilities.formatDate(new Date(), TIMEZONE, "hh:mm:ss a"),
      teams: teams,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "SERVER_ERROR",
      message:
        "Could not load sheet: " +
        (err && err.message ? err.message : String(err)),
    });
  }
}

function handleHostVerify_(cfg, payload) {
  var pinError = verifyHostPin_(cfg, payload);
  if (pinError) return pinError;

  var targetId = String((payload && payload.registrationId) || "")
    .trim()
    .toUpperCase();
  if (!targetId) {
    return jsonResponse_({
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Registration ID is required.",
    });
  }

  var rawMethod = String((payload && payload.paymentMethod) || "Cash").trim();
  var paymentMethod =
    rawMethod === "UPI" || rawMethod === "Online UPI" || rawMethod === "Cash"
      ? rawMethod
      : "Cash";
  var referenceNote = String((payload && payload.referenceNote) || "")
    .trim()
    .slice(0, 80);
  var hostName = String((payload && payload.hostName) || "")
    .trim()
    .slice(0, 60);
  var undo = Boolean(payload && payload.undo);

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(LOCK_TIMEOUT_MS);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "BUSY",
      message: "Server is busy. Please retry in a few seconds.",
    });
  }

  try {
    var ss = getSpreadsheet_(cfg);
    var sheet = getOrInitTab_(ss, cfg.sheetName);
    var rows = getDataRows_(sheet);
    var matchIdx = -1;

    for (var r = 0; r < rows.length; r++) {
      var rId = String(rows[r][1] || "").trim().toUpperCase();
      if (rId === targetId) {
        matchIdx = r;
        break;
      }
    }

    if (matchIdx === -1) {
      return jsonResponse_({
        ok: false,
        code: "NOT_FOUND",
        message: "Registration " + targetId + " was not found.",
      });
    }

    var matchedRow = rows[matchIdx];
    var canonicalId = String(matchedRow[1] || "").trim().toUpperCase();
    var eventName = String(matchedRow[3] || "").trim();
    var existingAmount =
      Number(matchedRow[27]) ||
      (Number(matchedRow[11]) || 1) * FEE_PER_PERSON_INR;
    var existingStatus = String(matchedRow[28] || "").trim();
    var existingStatusLower = existingStatus.toLowerCase();
    var existingRef = String(matchedRow[29] || "").replace(/^'/, "").trim();
    var existingProofUrl = String(matchedRow[30] || "").trim();
    var existingNotes = String(matchedRow[31] || "").trim();

    if (
      !undo &&
      (existingStatusLower === "payment verified" ||
        existingStatusLower === "verified")
    ) {
      return jsonResponse_({
        ok: true,
        alreadyVerified: true,
        registrationId: canonicalId,
        amountInr: existingAmount,
        paymentStatus: existingStatus,
        paymentRef: existingRef,
        notes: existingNotes,
        message: canonicalId + " is already marked as Payment Verified.",
      });
    }

    var finalAmount = existingAmount;
    if (
      !undo &&
      payload &&
      payload.amountInr !== undefined &&
      payload.amountInr !== null &&
      String(payload.amountInr).trim() !== ""
    ) {
      var parsedAmount = Math.round(Number(payload.amountInr));
      if (!isFinite(parsedAmount) || parsedAmount < 0 || parsedAmount > 100000) {
        return jsonResponse_({
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Please enter a valid payment amount between ₹0 and ₹1,00,000.",
        });
      }
      finalAmount = parsedAmount;
    }

    var stamp = Utilities.formatDate(new Date(), TIMEZONE, "dd-MMM hh:mm a");
    var newStatus = "";
    var newRef = "";
    var audit = "";

    if (!undo) {
      newStatus = "Payment Verified";
      if (paymentMethod === "Online UPI" && existingRef) {
        newRef = existingRef;
      } else if (referenceNote) {
        newRef = paymentMethod + " — " + referenceNote;
      } else {
        newRef = paymentMethod + " (On-Spot)";
      }
      audit =
        "Verified (" +
        paymentMethod +
        ")" +
        (finalAmount !== existingAmount
          ? " — Rs." + finalAmount + " (was Rs." + existingAmount + ")"
          : "") +
        (hostName ? " by " + hostName : "") +
        " at " +
        stamp;
    } else {
      newStatus = existingProofUrl ? "Pending Verification" : "Awaiting Payment";
      newRef = existingProofUrl ? existingRef : "";
      audit = "Reverted" + (hostName ? " by " + hostName : "") + " at " + stamp;
    }

    var newNotes = existingNotes ? existingNotes + " | " + audit : audit;

    // Update cols 28 (Amount), 29 (Status), 30 (Ref), and 32 (Notes) individually to preserve col 31 (Payment Proof URL)
    var rowNum = matchIdx + 2;
    if (!undo && finalAmount !== existingAmount) {
      sheet.getRange(rowNum, 28, 1, 1).setValue(finalAmount);
    }
    var statusCell = sheet.getRange(rowNum, 29, 1, 2);
    statusCell.setNumberFormat("@");
    statusCell.setValues([[newStatus, sanitizeCell_(newRef)]]);
    var notesCell = sheet.getRange(rowNum, 32, 1, 1);
    notesCell.setNumberFormat("@");
    notesCell.setValue(sanitizeCell_(newNotes));

    // Mirror update into the matching event-wise tab if present (best-effort)
    try {
      var eventTab = findEventTabByTitle_(eventName);
      if (eventTab && eventTab !== cfg.sheetName) {
        var eventSheet = ss.getSheetByName(eventTab);
        if (eventSheet) {
          var eventRows = getDataRows_(eventSheet);
          for (var er = 0; er < eventRows.length; er++) {
            if (
              String(eventRows[er][1] || "").trim().toUpperCase() === canonicalId
            ) {
              var evRowNum = er + 2;
              if (!undo && finalAmount !== existingAmount) {
                eventSheet.getRange(evRowNum, 28, 1, 1).setValue(finalAmount);
              }
              var evStatusCell = eventSheet.getRange(evRowNum, 29, 1, 2);
              evStatusCell.setNumberFormat("@");
              evStatusCell.setValues([[newStatus, sanitizeCell_(newRef)]]);
              var evNotesCell = eventSheet.getRange(evRowNum, 32, 1, 1);
              evNotesCell.setNumberFormat("@");
              evNotesCell.setValue(sanitizeCell_(newNotes));
              break;
            }
          }
        }
      }
    } catch (mirrorErr) {
      Logger.log("Event tab mirror error (host_verify): " + mirrorErr);
    }

    SpreadsheetApp.flush();

    return jsonResponse_({
      ok: true,
      registrationId: canonicalId,
      amountInr: undo ? existingAmount : finalAmount,
      paymentStatus: newStatus,
      paymentRef: newRef,
      notes: newNotes,
      message: undo
        ? "Verification reverted for " + canonicalId + "."
        : "Payment verified for " + canonicalId + " (₹" + finalAmount + ").",
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "SERVER_ERROR",
      message:
        "Sheet update failed: " +
        (err && err.message ? err.message : String(err)),
    });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  try {
    var cfg = getConfig_();
    var sheet = getSheet_(cfg);
    var rows = getDataRows_(sheet);
    var registered = countRegistered_(rows);
    var pastDeadline = isPastDeadline_(new Date(), cfg.deadlineIst);
    var fullEvents = getFullEvents_(rows, cfg);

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
      open: open,
      reason: reason,
      fullEvents: fullEvents,
      deadlineIst: cfg.deadlineIst,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      message: "Could not load registration status: " + err.message,
    });
  }
}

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
    var rawContents =
      e && e.postData && e.postData.contents ? e.postData.contents : "";
    payload = JSON.parse(rawContents);
  } catch (err) {
    return jsonResponse_({
      ok: false,
      code: "INVALID_JSON",
      message: "Invalid request format.",
    });
  }

  var providedToken = String((payload && payload.token) || "").trim();
  if (!cfg.sharedToken || providedToken !== cfg.sharedToken) {
    return jsonResponse_({
      ok: false,
      code: "UNAUTHORIZED",
      message: "Unauthorized submission.",
    });
  }

  var earlyAction = String((payload && payload.action) || "")
    .trim()
    .toLowerCase();
  if (earlyAction === "host_list") {
    return handleHostList_(cfg, payload);
  }
  if (earlyAction === "host_verify") {
    return handleHostVerify_(cfg, payload);
  }

  if (payload && String(payload.honeypot || "").trim() !== "") {
    return jsonResponse_({
      ok: true,
      registrationId: "",
      message: "Submission received.",
    });
  }

  var elapsedMs = Number(payload && payload.elapsedMs);
  if (!isFinite(elapsedMs) || elapsedMs < MIN_ELAPSED_MS) {
    return jsonResponse_({
      ok: false,
      code: "TOO_FAST",
      message:
        "Please take a moment to review your details before submitting.",
    });
  }

  var action = String((payload && payload.action) || "register")
    .trim()
    .toLowerCase();
  if (action === "confirm_payment") {
    return handleConfirmPayment_(cfg, payload);
  }

  var validation = validatePayload_(payload, cfg.paymentRequired);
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
      message:
        "Server is busy processing other registrations. Please retry in a few seconds.",
    });
  }

  var regId = "";

  try {
    var now = new Date();
    var ss = getSpreadsheet_(cfg);
    var sheet = getOrInitTab_(ss, cfg.sheetName);
    var rows = getDataRows_(sheet);
    var registered = countRegistered_(rows);

    // 1. Idempotent retry check
    if (team.submissionKey) {
      var idempotencyMarker = "idempotency:" + team.submissionKey;
      for (var i = 0; i < rows.length; i++) {
        var rowNotes = String(rows[i][31] || "");
        if (rowNotes.indexOf(idempotencyMarker) !== -1) {
          var existingId = String(rows[i][1] || "").trim();
          var existingTeam = String(rows[i][5] || "").trim();
          var existingPayStatus = String(rows[i][28] || "").trim();
          return jsonResponse_({
            ok: true,
            deduped: true,
            registrationId: existingId,
            teamName: existingTeam,
            eventName: team.eventName,
            amountInr: team.amountInr,
            paymentStatus: existingPayStatus || team.paymentStatus,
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
        message: "Registrations are currently closed.",
      });
    }

    if (isPastDeadline_(now, cfg.deadlineIst)) {
      return jsonResponse_({
        ok: false,
        code: "CLOSED",
        message: "Registrations are currently closed.",
      });
    }

    // 3. Capacity check
    if (registered >= cfg.capacity) {
      return jsonResponse_({
        ok: false,
        code: "FULL",
        message: "Registrations are full.",
      });
    }

    // 3b. Closed event check & per-event capacity check (E-Sports: Free Fire MAX capped at 30 teams)
    if (CLOSED_EVENTS[team.eventId]) {
      return jsonResponse_({
        ok: false,
        code: "EVENT_FULL",
        eventId: team.eventId,
        field: "eventId",
        fullEvents: getFullEvents_(rows, cfg),
        message:
          "Registrations for " +
          team.eventName +
          " are now closed. Please choose another event.",
      });
    }

    var eventLimit = getEventLimit_(team.eventId, cfg);
    if (eventLimit > 0) {
      var eventCount = countEventRegistered_(rows, team.eventId);
      if (eventCount >= eventLimit) {
        return jsonResponse_({
          ok: false,
          code: "EVENT_FULL",
          eventId: team.eventId,
          field: "eventId",
          fullEvents: getFullEvents_(rows, cfg),
          message:
            "Maximum registrations reached for " +
            team.eventName +
            ". Please choose another event.",
        });
      }
    }

    // 4. Duplicate participant emails & phones (across Leader + Members 2-5), team name, project title, and Transaction ID checks
    var EMAIL_COLS = [14, 17, 20, 23, 26];
    var PHONE_COLS = [13, 16, 19, 22, 25];
    var existingEmails = {};
    var existingPhones = {};

    var targetTeamLower = team.teamName.toLowerCase();
    var targetEventLower = team.eventName.toLowerCase();
    var targetProjLower = team.expoProjectTitle.toLowerCase();
    var targetTxnLower = team.transactionId.toLowerCase();

    for (var r = 0; r < rows.length; r++) {
      for (var ec = 0; ec < EMAIL_COLS.length; ec++) {
        var rEm = normalizeEmail_(rows[r][EMAIL_COLS[ec]]);
        if (rEm) existingEmails[rEm] = true;
      }
      for (var pc = 0; pc < PHONE_COLS.length; pc++) {
        var rawPh = String(rows[r][PHONE_COLS[pc]] || "").replace(/^'/, "");
        var rPh = normalizeIndianPhone_(rawPh);
        if (rPh) existingPhones[rPh] = true;
      }

      var rowEventLower = String(rows[r][3] || "").trim().toLowerCase();
      var rowProjLower = String(rows[r][4] || "").trim().toLowerCase();
      var rowTeamLower = String(rows[r][5] || "").trim().toLowerCase();
      var rowTxnLower = String(rows[r][29] || "")
        .replace(/^'/, "")
        .trim()
        .toLowerCase();

      if (targetTxnLower && rowTxnLower && rowTxnLower === targetTxnLower) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_TRANSACTION",
          field: "transactionId",
          message:
            "This Transaction ID has already been used for another registration.",
        });
      }

      if (
        team.teamSize >= 2 &&
        rowEventLower === targetEventLower &&
        rowTeamLower &&
        rowTeamLower === targetTeamLower
      ) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_TEAM",
          field: "teamName",
          message:
            'Team name "' +
            team.teamName +
            '" is already registered for ' +
            team.eventName +
            ".",
        });
      }

      if (
        team.eventId === "expo" &&
        targetProjLower &&
        rowProjLower &&
        rowProjLower === targetProjLower
      ) {
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_PROJECT",
          field: "expoProjectTitle",
          message:
            'Project "' +
            team.expoProjectTitle +
            '" is already registered for the Day 2 Expo.',
        });
      }
    }

    if (existingEmails[team.leader.email]) {
      var leaderDupEmailMsg =
        "This email is already registered for SPARKON 2K26. Each participant can join only 1 event (either a Day-1 competition or the Day-2 Expo).";
      return jsonResponse_({
        ok: false,
        code: "DUPLICATE_EMAIL",
        field: "leader.email",
        fieldErrors: { "leader.email": leaderDupEmailMsg },
        message: leaderDupEmailMsg,
      });
    }
    for (var mi = 0; mi < team.members.length; mi++) {
      if (existingEmails[team.members[mi].email]) {
        var memEmailField = "members." + mi + ".email";
        var memEmailMsg =
          "Member " +
          (mi + 2) +
          "'s email is already registered for SPARKON 2K26. Each participant can join only 1 event.";
        var memEmailErrs = {};
        memEmailErrs[memEmailField] = memEmailMsg;
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_EMAIL",
          field: memEmailField,
          fieldErrors: memEmailErrs,
          message: memEmailMsg,
        });
      }
    }

    if (existingPhones[team.leader.phone]) {
      var leaderDupPhoneMsg =
        "This contact number is already registered for SPARKON 2K26. Each participant can join only 1 event.";
      return jsonResponse_({
        ok: false,
        code: "DUPLICATE_PHONE",
        field: "leader.phone",
        fieldErrors: { "leader.phone": leaderDupPhoneMsg },
        message: leaderDupPhoneMsg,
      });
    }
    for (var pi = 0; pi < team.members.length; pi++) {
      if (existingPhones[team.members[pi].phone]) {
        var memPhoneField = "members." + pi + ".phone";
        var memPhoneMsg =
          "Member " +
          (pi + 2) +
          "'s contact number is already registered for SPARKON 2K26. Each participant can join only 1 event.";
        var memPhoneErrs = {};
        memPhoneErrs[memPhoneField] = memPhoneMsg
        return jsonResponse_({
          ok: false,
          code: "DUPLICATE_PHONE",
          field: memPhoneField,
          fieldErrors: memPhoneErrs,
          message: memPhoneMsg,
        });
      }
    }

    // 5. Generate sequential ID & optionally upload payment proof to Drive inside lock
    regId = generateNextRegistrationId_(rows);

    var proofUrl = "";
    if (team.paymentProof) {
      try {
        proofUrl = savePaymentProofToDrive_(cfg, regId, team);
      } catch (uploadErr) {
        Logger.log("Drive upload error: " + uploadErr);
        var errDetail =
          uploadErr && uploadErr.message ? uploadErr.message : String(uploadErr);
        return jsonResponse_({
          ok: false,
          code: "UPLOAD_ERROR",
          message:
            "Could not save payment screenshot (" + errDetail + "). Please retry.",
        });
      }
    }

    var timestampIst = Utilities.formatDate(
      now,
      TIMEZONE,
      "yyyy-MM-dd HH:mm:ss 'IST'"
    );

    var m2 = team.members[0] || { fullName: "", phone: "", email: "" };
    var m3 = team.members[1] || { fullName: "", phone: "", email: "" };
    var m4 = team.members[2] || { fullName: "", phone: "", email: "" };
    var m5 = team.members[3] || { fullName: "", phone: "", email: "" };

    var rowValues = [
      timestampIst,
      regId,
      team.eventCategory,
      team.eventName,
      sanitizeCell_(team.expoProjectTitle),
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
      sanitizeCell_(m5.fullName),
      m5.phone,
      m5.email,
      team.amountInr,
      team.paymentStatus,
      sanitizeCell_(team.transactionId),
      proofUrl,
      team.submissionKey ? "idempotency:" + team.submissionKey : "",
    ];

    appendRowAsText_(sheet, rowValues);

    if (team.eventSheetTab && team.eventSheetTab !== cfg.sheetName) {
      var eventSheet = getOrInitTab_(ss, team.eventSheetTab);
      appendRowAsText_(eventSheet, rowValues);
    }

    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  sendLeaderConfirmationEmail_(regId, team);

  return jsonResponse_({
    ok: true,
    registrationId: regId,
    teamName: team.teamName,
    eventName: team.eventName,
    amountInr: team.amountInr,
    paymentStatus: team.paymentStatus,
    message: "Registration confirmed!",
  });
}
