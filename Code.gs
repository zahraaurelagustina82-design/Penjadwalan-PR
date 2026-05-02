// ============================================================
//  STUDY PLANNER – Google Apps Script
//  Semua request lewat doGet (query params) untuk bypass CORS
// ============================================================

var SHEET_NAME = "Tugas";

// ============================================================
//  doGet – Router utama, handle semua action
// ============================================================
function doGet(e) {
  try {
    var action = (e.parameter && e.parameter.action) ? e.parameter.action : "get";

    if (action === "get")    return getAllTasks();
    if (action === "add")    return addTask(e.parameter);
    if (action === "update") return updateStatus(e.parameter);
    if (action === "delete") return deleteTask(e.parameter);
    if (action === "edit")   return editTask(e.parameter);

    return jsonResponse({ status: "error", message: "Action tidak dikenal" });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}

// ============================================================
//  GET – Ambil semua tugas
// ============================================================
function getAllTasks() {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();
  data.shift(); // hapus header

  var formatted = data.map(function(row) {
    // Fix Deadline (index 6)
    var deadline = row[6];
    if (deadline instanceof Date) {
      var y = deadline.getFullYear();
      var m = String(deadline.getMonth() + 1).padStart(2, "0");
      var d = String(deadline.getDate()).padStart(2, "0");
      row[6] = y + "-" + m + "-" + d;
    } else if (typeof deadline === "string" && deadline.length > 10) {
      row[6] = deadline.substring(0, 10);
    }
    // Fix Jam (index 7)
    var jam = row[7];
    if (jam instanceof Date) {
      var hh = String(jam.getHours()).padStart(2, "0");
      var mm = String(jam.getMinutes()).padStart(2, "0");
      row[7] = hh + ":" + mm;
    } else if (typeof jam === "string" && jam.length > 5) {
      row[7] = jam.substring(0, 5);
    }
    return row;
  });

  return jsonResponse({ status: "success", data: formatted });
}

// ============================================================
//  ADD – Tambah tugas baru
// ============================================================
function addTask(params) {
  var sheet   = getSheet();
  var lastRow = sheet.getLastRow();
  var no      = lastRow;

  // Log semua params untuk debug
  Logger.log("addTask params: " + JSON.stringify(params));

  var deadlineStr = params.deadline ? String(params.deadline).substring(0, 10) : "";

  var row = [
    no,
    params.mataPelajaran || "",
    params.namaGuru      || "",
    params.namaTugas     || "",
    "Belum",
    params.keterangan    || "",
    deadlineStr,
    params.jam           || "",
    new Date()
  ];

  Logger.log("row to insert: " + JSON.stringify(row));
  sheet.appendRow(row);
  sheet.getRange(sheet.getLastRow(), 7).setNumberFormat("@"); // kolom 7 = Deadline

  return jsonResponse({ status: "success" });
}

// ============================================================
//  EDIT – Update semua field tugas
// ============================================================
function editTask(params) {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(params.no)) {
      var deadlineStr = params.deadline ? String(params.deadline).substring(0, 10) : "";
      sheet.getRange(i + 1, 2).setValue(params.mataPelajaran || "");
      sheet.getRange(i + 1, 3).setValue(params.namaGuru      || "");
      sheet.getRange(i + 1, 4).setValue(params.namaTugas     || "");
      sheet.getRange(i + 1, 6).setValue(params.keterangan    || "");
      sheet.getRange(i + 1, 7).setValue(deadlineStr);
      sheet.getRange(i + 1, 7).setNumberFormat("@");
      sheet.getRange(i + 1, 8).setValue(params.jam           || "");
      return jsonResponse({ status: "success" });
    }
  }
  return jsonResponse({ status: "error", message: "Data tidak ditemukan" });
}

// ============================================================
//  UPDATE – Ubah status tugas
// ============================================================
function updateStatus(params) {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(params.no)) {
      sheet.getRange(i + 1, 5).setValue(params.status); // Kolom 5 = Status
      return jsonResponse({ status: "success" });
    }
  }
  return jsonResponse({ status: "error", message: "Data tidak ditemukan" });
}

// ============================================================
//  DELETE – Hapus tugas
// ============================================================
function deleteTask(params) {
  var sheet = getSheet();
  var data  = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(params.no)) {
      sheet.deleteRow(i + 1);
      return jsonResponse({ status: "success" });
    }
  }
  return jsonResponse({ status: "error", message: "Data tidak ditemukan" });
}

// ============================================================
//  HELPER – Ambil / buat sheet
// ============================================================
function getSheet() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["No", "Mata Pelajaran", "Nama Guru", "Nama Tugas", "Status", "Keterangan", "Deadline", "Jam", "Timestamp"]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold");
  }
  return sheet;
}

// ============================================================
//  HELPER – JSON response
// ============================================================
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
