"use strict";

const XLSX = require("xlsx");

function loadBooks(filepath) {
  const wb   = XLSX.readFile(filepath);
  const ws   = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });

  return rows.map(row => ({
    id        : String(row["ID"]        || row["id"]        || ""),
    judul     : String(row["Judul"]     || row["judul"]     || ""),
    pengarang : String(row["Pengarang"] || row["pengarang"] || ""),
    tahun     : String(row["Tahun"]     || row["tahun"]     || ""),
    kategori  : String(row["Kategori"]  || row["kategori"]  || ""),
    penerbit  : String(row["Penerbit"]  || row["penerbit"]  || ""),
    deskripsi : String(row["Deskripsi"] || row["deskripsi"] || ""),
  }));
}

module.exports = { loadBooks };