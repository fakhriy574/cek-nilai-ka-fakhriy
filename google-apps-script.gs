/**
 * GOOGLE APPS SCRIPT - DATABASE GOOGLE SHEETS UNTUK DAPUR 3D KELAS KA FAKHRIY
 *
 * Cara pasang (2 menit):
 * 1. Buka https://sheets.new untuk membuat Google Spreadsheet baru.
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus seluruh kode bawaan, lalu tempel (paste) seluruh isi file ini.
 * 4. (Opsional) Samakan PASSWORD_GURU di bawah dengan passwordGuru di data.js.
 * 5. Klik tombol "Terapkan" (Deploy) -> "Deployment baru" (New deployment).
 * 6. Pilih jenis "Aplikasi web" (Web app):
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 7. Klik "Terapkan" -> Izinkan akses -> Salin URL Web App (berakhiran /exec).
 * 8. Tempel URL tersebut ke data.js (bagian googleSheetUrl) atau lewat Panel Rahasia Ka Fakhriy.
 */

const PASSWORD_GURU = "fakhriy123";
const SHEET_NILAI = "Nilai_Murid";
const SHEET_PESAN = "Pesan_Murid";

function getOrCreateSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let nilaiSheet = ss.getSheetByName(SHEET_NILAI);
  if (!nilaiSheet) {
    nilaiSheet = ss.insertSheet(SHEET_NILAI);
    nilaiSheet.appendRow(["Nama", "Kelas", "Mapel", "Nilai", "KKM", "Catatan", "Terakhir Diubah"]);
    nilaiSheet.getRange("A1:G1").setFontWeight("bold").setBackground("#FFE8A3");
    nilaiSheet.setFrozenRows(1);
  }

  let pesanSheet = ss.getSheetByName(SHEET_PESAN);
  if (!pesanSheet) {
    pesanSheet = ss.insertSheet(SHEET_PESAN);
    pesanSheet.appendRow(["Waktu", "Nama", "Kelas", "Sifat Ka Fakhriy", "Pesan untuk Ka Fakhriy", "Karakter 3D"]);
    pesanSheet.getRange("A1:F1").setFontWeight("bold").setBackground("#D9ECFF");
    pesanSheet.setFrozenRows(1);
  }

  return { nilaiSheet, pesanSheet };
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalize(text) {
  return String(text || "").trim().toLowerCase();
}

function readGradesAsStudents(nilaiSheet) {
  const values = nilaiSheet.getDataRange().getValues();
  const byKey = {};
  const students = [];

  for (let i = 1; i < values.length; i += 1) {
    const row = values[i];
    const nama = String(row[0] || "").trim();
    const kelas = String(row[1] || "").trim() || "Kelas 6";
    const mapel = String(row[2] || "").trim();
    const skor = Number(row[3]);
    const kkmRaw = row[4] === "" || row[4] === null ? 75 : Number(row[4]);
    const kkm = Number.isFinite(kkmRaw) ? kkmRaw : 75;
    const catatan = String(row[5] || "").trim();

    if (!nama || !mapel || !Number.isFinite(skor)) continue;

    const key = normalize(nama) + "|" + normalize(kelas);
    if (!byKey[key]) {
      byKey[key] = { nama, kelas, nilai: {} };
      students.push(byKey[key]);
    }
    byKey[key].nilai[mapel] = { skor, kkm, catatan };
  }

  return students;
}

function readMessages(pesanSheet) {
  const values = pesanSheet.getDataRange().getValues();
  const messages = [];

  for (let i = 1; i < values.length; i += 1) {
    const row = values[i];
    const waktu = String(row[0] || "").trim();
    const nama = String(row[1] || "").trim();
    const kelas = String(row[2] || "").trim();
    const kesan = String(row[3] || "").trim();
    const pesan = String(row[4] || "").trim();
    const karakter = String(row[5] || "").trim();

    if (!nama || (!kesan && !pesan)) continue;
    messages.push({
      studentKey: normalize(nama) + "|" + normalize(kelas),
      nama,
      kelas,
      kesan,
      pesan,
      karakter,
      waktu
    });
  }

  return messages;
}

function upsertRowsInSheet(nilaiSheet, rows) {
  const values = nilaiSheet.getDataRange().getValues();
  const rowIndexByKey = {};

  for (let i = 1; i < values.length; i += 1) {
    const key = normalize(values[i][0]) + "|" + normalize(values[i][1]) + "|" + normalize(values[i][2]);
    rowIndexByKey[key] = i + 1; // 1-based sheet row
  }

  const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Jakarta", "dd MMM yyyy HH:mm");

  for (let r = 0; r < rows.length; r += 1) {
    const item = rows[r];
    const nama = String(item.nama || "").trim();
    const kelas = String(item.kelas || "").trim() || "Kelas 6";
    const mapel = String(item.mapel || "").trim();
    const skor = Number(item.skor);
    const kkm = Number.isFinite(Number(item.kkm)) ? Number(item.kkm) : 75;
    const catatan = String(item.catatan || "").trim();

    if (!nama || !mapel || !Number.isFinite(skor)) continue;

    const key = normalize(nama) + "|" + normalize(kelas) + "|" + normalize(mapel);
    const rowData = [nama, kelas, mapel, skor, kkm, catatan, nowStr];
    if (rowIndexByKey[key]) {
      nilaiSheet.getRange(rowIndexByKey[key], 1, 1, 7).setValues([rowData]);
    } else {
      nilaiSheet.appendRow(rowData);
      rowIndexByKey[key] = nilaiSheet.getLastRow();
    }
  }
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "getGrades";
    const { nilaiSheet } = getOrCreateSheets();

    if (action === "ping") {
      return jsonResponse({ ok: true, status: "connected", sheetNilai: SHEET_NILAI, sheetPesan: SHEET_PESAN });
    }

    if (action === "getGrades") {
      const students = readGradesAsStudents(nilaiSheet);
      return jsonResponse({ ok: true, students });
    }

    return jsonResponse({ ok: false, error: "Action GET tidak dikenal." });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const payload = JSON.parse(raw);
    const action = String(payload.action || "");
    const { nilaiSheet, pesanSheet } = getOrCreateSheets();

    // Public student endpoint: submit mandatory Ka Fakhriy traits & message.
    if (action === "submitMessage") {
      const nama = String(payload.nama || "").trim();
      const kelas = String(payload.kelas || "").trim();
      const kesan = String(payload.kesan || "").trim();
      const pesan = String(payload.pesan || "").trim();
      const karakter = String(payload.karakter || "").trim();
      const waktu = String(payload.waktu || "").trim() ||
        Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Jakarta", "dd MMM yyyy HH:mm");

      if (!nama || !kesan || !pesan) {
        return jsonResponse({ ok: false, error: "Nama, sifat Ka Fakhriy, dan pesan wajib diisi." });
      }
      pesanSheet.appendRow([waktu, nama, kelas, kesan, pesan, karakter]);
      return jsonResponse({ ok: true });
    }

    // Teacher-protected endpoints below require PASSWORD_GURU.
    if (String(payload.password || "") !== PASSWORD_GURU) {
      return jsonResponse({ ok: false, error: "Kata sandi guru tidak cocok dengan Apps Script." });
    }

    if (action === "getTeacherBundle") {
      return jsonResponse({
        ok: true,
        students: readGradesAsStudents(nilaiSheet),
        messages: readMessages(pesanSheet)
      });
    }

    if (action === "saveGrade" && payload.entry) {
      upsertRowsInSheet(nilaiSheet, [payload.entry]);
      return jsonResponse({ ok: true, students: readGradesAsStudents(nilaiSheet) });
    }

    if (action === "bulkImport" && Array.isArray(payload.rows)) {
      upsertRowsInSheet(nilaiSheet, payload.rows);
      return jsonResponse({ ok: true, students: readGradesAsStudents(nilaiSheet) });
    }

    if (action === "deleteGrade") {
      const targetKey = normalize(payload.nama) + "|" + normalize(payload.kelas) + "|" + normalize(payload.mapel);
      const values = nilaiSheet.getDataRange().getValues();
      for (let i = values.length - 1; i >= 1; i -= 1) {
        const key = normalize(values[i][0]) + "|" + normalize(values[i][1]) + "|" + normalize(values[i][2]);
        if (key === targetKey) {
          nilaiSheet.deleteRow(i + 1);
        }
      }
      return jsonResponse({ ok: true, students: readGradesAsStudents(nilaiSheet) });
    }

    if (action === "clearAll") {
      if (nilaiSheet.getLastRow() > 1) {
        nilaiSheet.deleteRows(2, nilaiSheet.getLastRow() - 1);
      }
      if (pesanSheet.getLastRow() > 1) {
        pesanSheet.deleteRows(2, pesanSheet.getLastRow() - 1);
      }
      return jsonResponse({ ok: true, students: [], messages: [] });
    }

    return jsonResponse({ ok: false, error: "Action POST tidak dikenal." });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
