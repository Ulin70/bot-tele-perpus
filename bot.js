"use strict";

const TelegramBot = require("node-telegram-bot-api");
const { loadBooks }          = require("./excelLoader");
const { buildIndex, search } = require("./tfidf");

const BOT_TOKEN  = "8620907281:AAFY5XilTC0VuWkqMALm7C-n9-eYnbLFWR8";
const EXCEL_FILE = "./books.xlsx";
const TOP_K      = 5;

console.log("📚 Memuat dataset dari Excel...");
const books = loadBooks(EXCEL_FILE);
console.log(`   ✓ ${books.length} buku dimuat`);

console.log("🔧 Membangun indeks TF-IDF...");
const { tfidfMatrix, idf } = buildIndex(books);
console.log("   ✓ Indeks selesai\n");

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// Helper: kirim pesan dengan fallback jika Markdown gagal
async function safeSend(chatId, text, opts = {}) {
  try {
    await bot.sendMessage(chatId, text, opts);
  } catch (err) {
    console.error("sendMessage error:", err.message);
    try {
      await bot.sendMessage(chatId, text.replace(/[*_`]/g, ""));
    } catch (e) {
      console.error("fallback error:", e.message);
    }
  }
}

// Format hasil buku - pakai Markdown biasa (bukan V2)
function formatResult(book, score, rank) {
  const barLen = Math.round(score * 10);
  const bar    = "█".repeat(barLen) + "░".repeat(10 - barLen);
  const persen = (score * 100).toFixed(1);
  const desc   = String(book.deskripsi || "").slice(0, 200);

  // Bersihkan karakter Markdown dari data buku
  const clean = (t) => String(t || "").replace(/[*_`\[\]]/g, "").trim();

  return (
    `────────────────────\n` +
    `*${rank}. ${clean(book.judul)}*\n` +
    `👤 ${clean(book.pengarang)} (${book.tahun})\n` +
    `🏷 Kategori: ${clean(book.kategori)}\n` +
    `📊 Relevansi: ${bar} ${persen}%\n` +
    `📝 ${clean(desc)}`
  );
}

// /start
bot.onText(/\/start/, async (msg) => {
  const nama = msg.from.first_name || "Pengguna";
  const text =
    `👋 Halo, *${nama}*!\n\n` +
    `🏛 *Selamat datang di Bot Perpustakaan*\n` +
    `Sistem pencarian buku berbasis *TF-IDF*\n\n` +
    `📌 *Cara pakai:*\n` +
    `Ketik kata kunci buku yang dicari\n` +
    `Bisa judul, pengarang, atau topik\n\n` +
    `📌 *Perintah:*\n` +
    `/start - Pesan selamat datang\n` +
    `/help - Panduan penggunaan\n` +
    `/list - Semua buku\n` +
    `/kategori - Filter per kategori`;
  await safeSend(msg.chat.id, text, { parse_mode: "Markdown" });
});

// /help
bot.onText(/\/help/, async (msg) => {
  const text =
    `📚 *Panduan Bot Perpustakaan*\n\n` +
    `🔍 *Contoh Pencarian:*\n` +
    `• \`python pemrograman\`\n` +
    `• \`algoritma struktur data\`\n` +
    `• \`sejarah islam\`\n` +
    `• \`machine learning AI\`\n\n` +
    `📊 *Tentang TF-IDF:*\n` +
    `Bot menggunakan *Term Frequency-Inverse Document Frequency* + *Cosine Similarity* untuk mencari buku paling relevan.\n\n` +
    `🏆 *Skor Relevansi:*\n` +
    `Semakin tinggi %, semakin relevan bukunya.`;
  await safeSend(msg.chat.id, text, { parse_mode: "Markdown" });
});

// /list - halaman 1
// /list_2, /list_3, dst - halaman berikutnya
bot.onText(/\/list(?:_(\d+))?$/, async (msg, match) => {
  const PAGE_SIZE = 50;
  const page      = Math.max(1, parseInt(match[1]) || 1);
  const totalPage = Math.ceil(books.length / PAGE_SIZE);
  const start     = (page - 1) * PAGE_SIZE;
  const slice     = books.slice(start, start + PAGE_SIZE);

  if (page > totalPage) {
    await safeSend(msg.chat.id, `⚠️ Halaman maksimal adalah ${totalPage}. Ketik /list_${totalPage} untuk halaman terakhir.`);
    return;
  }

  // Kirim sebagai plain text - hindari semua masalah Markdown
  const clean = (t) => String(t || "").replace(/[*_`\[\]]/g, "").trim();

  const lines = ["📚 Daftar Buku (Hal. " + page + "/" + totalPage + ")\n"];
  slice.forEach((b, i) => {
    lines.push((start + i + 1) + ". " + clean(b.judul) + "\n    " + clean(b.pengarang) + " (" + b.tahun + ") | " + clean(b.kategori));
  });

  const nav = [];
  if (page > 1)          nav.push("⬅️ /list_" + (page - 1));
  if (page < totalPage)  nav.push("/list_" + (page + 1) + " ➡️");
  if (nav.length) lines.push("\n" + nav.join("   "));

  // Kirim tanpa parse_mode agar tidak ada masalah entity
  await safeSend(msg.chat.id, lines.join("\n"));
});

// /kategori
bot.onText(/\/kategori/, async (msg) => {
  const kategoriList = [...new Set(books.map(b => b.kategori))].sort();
  const keyboard = kategoriList.map(k => ([{ text: k, callback_data: `kat:${k}` }]));
  await safeSend(msg.chat.id, "🏷 *Pilih kategori buku:*", {
    parse_mode   : "Markdown",
    reply_markup : { inline_keyboard: keyboard },
  });
});

// Callback tombol kategori (dengan pagination)
bot.on("callback_query", async (cbq) => {
  await bot.answerCallbackQuery(cbq.id);

  const data = cbq.data;
  const chatId = cbq.message.chat.id;

  // Format callback: "kat:Teknologi" atau "kat:Teknologi:2"
  if (!data.startsWith("kat:")) return;

  const parts   = data.split(":");
  const kat     = parts[1];
  const page    = Math.max(1, parseInt(parts[2]) || 1);
  const PAGE_SIZE = 30;

  const hasil     = books.filter(b => b.kategori === kat);
  const totalPage = Math.ceil(hasil.length / PAGE_SIZE);
  const start     = (page - 1) * PAGE_SIZE;
  const slice     = hasil.slice(start, start + PAGE_SIZE);

  if (!slice.length) {
    await safeSend(chatId, "Tidak ada buku dalam kategori ini.");
    return;
  }

  const clean = (t) => String(t || "").replace(/[*_`\[\]]/g, "").trim();

  const lines = [
    "📚 Buku kategori " + kat + " (Hal. " + page + "/" + totalPage + ")",
    "Total: " + hasil.length + " buku\n"
  ];
  slice.forEach((b, i) => {
    lines.push((start + i + 1) + ". " + clean(b.judul) + "\n    " + clean(b.pengarang) + " (" + b.tahun + ")");
  });

  // Tombol navigasi halaman
  const navButtons = [];
  if (page > 1)         navButtons.push({ text: "⬅️ Prev", callback_data: "kat:" + kat + ":" + (page - 1) });
  if (page < totalPage) navButtons.push({ text: "Next ➡️", callback_data: "kat:" + kat + ":" + (page + 1) });

  const keyboard = navButtons.length ? { inline_keyboard: [navButtons] } : undefined;

  try {
    await bot.editMessageText(lines.join("\n"), {
      chat_id      : chatId,
      message_id   : cbq.message.message_id,
      reply_markup : keyboard,
    });
  } catch (err) {
    await safeSend(chatId, lines.join("\n"), keyboard ? { reply_markup: keyboard } : {});
  }
});

// Pencarian teks bebas
bot.on("message", async (msg) => {
  if (!msg.text || msg.text.startsWith("/")) return;

  const query  = msg.text.trim();
  const chatId = msg.chat.id;

  console.log(`[QUERY] "${query}"`);
  await safeSend(chatId, `🔍 Mencari: *${query}*...`, { parse_mode: "Markdown" });

  const results = search(query, books, tfidfMatrix, idf, TOP_K);
  console.log(`[HASIL] ${results.length} buku ditemukan`);

  if (!results.length) {
    await safeSend(chatId, "😔 Tidak ditemukan buku yang relevan.\nCoba kata kunci lain.");
    return;
  }

  await safeSend(chatId, `✅ Ditemukan *${results.length} buku* relevan:`, { parse_mode: "Markdown" });

  for (const [idx, { book, score }] of results.entries()) {
    const pesan = formatResult(book, score, idx + 1);
    console.log(`[KIRIM] Buku ${idx + 1}: ${book.judul}`);
    await safeSend(chatId, pesan, { parse_mode: "Markdown" });
  }
});

bot.on("polling_error", (err) => console.error("Polling error:", err.message));
process.on("unhandledRejection", (reason) => console.error("Unhandled:", reason));

console.log("🤖 Bot berjalan... tekan Ctrl+C untuk berhenti");