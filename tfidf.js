"use strict";

// ─── Stopword Bahasa Indonesia ───────────────────────────────────────────────
const STOPWORDS = new Set([
  "yang","dan","di","ke","dari","ini","itu","dengan","untuk","pada",
  "adalah","dalam","atau","juga","sudah","saya","kamu","kami","mereka",
  "akan","bisa","ada","tidak","ya","lagi","seperti","oleh","tentang",
  "hingga","karena","serta","bahwa","namun","dapat","lebih","buku",
  "membahas","meliputi","mencakup","sebuah","suatu","para","secara",
]);

// ─── Preprocessing ───────────────────────────────────────────────────────────
function preprocess(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(t => t.length > 2 && !STOPWORDS.has(t));
}

// ─── Bangun Indeks TF-IDF ────────────────────────────────────────────────────
function buildIndex(books) {
  const corpusTokens = books.map(b =>
    preprocess(`${b.judul} ${b.pengarang} ${b.kategori} ${b.deskripsi}`)
  );

  const N = corpusTokens.length;

  // Document Frequency
  const df = {};
  for (const tokens of corpusTokens) {
    for (const term of new Set(tokens)) {
      df[term] = (df[term] || 0) + 1;
    }
  }

  // IDF (smooth)
  const idf = {};
  for (const [term, freq] of Object.entries(df)) {
    idf[term] = Math.log((N + 1) / (freq + 1)) + 1;
  }

  // TF-IDF per dokumen
  const tfidfMatrix = corpusTokens.map(tokens => {
    const tf = {};
    for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
    const total = tokens.length || 1;
    const vec = {};
    for (const [term, count] of Object.entries(tf)) {
      vec[term] = (count / total) * (idf[term] || 0);
    }
    return vec;
  });

  return { tfidfMatrix, idf };
}

// ─── Cosine Similarity ───────────────────────────────────────────────────────
function cosineSim(a, b) {
  const common = Object.keys(a).filter(k => k in b);
  if (!common.length) return 0;
  const dot   = common.reduce((s, k) => s + a[k] * b[k], 0);
  const normA = Math.sqrt(Object.values(a).reduce((s, v) => s + v * v, 0));
  const normB = Math.sqrt(Object.values(b).reduce((s, v) => s + v * v, 0));
  return normA && normB ? dot / (normA * normB) : 0;
}

// ─── Fungsi Pencarian ────────────────────────────────────────────────────────
function search(query, books, tfidfMatrix, idf, topK = 5) {
  const qTokens = preprocess(query);
  if (!qTokens.length) return [];

  // Buat vektor query
  const tfQ = {};
  for (const t of qTokens) tfQ[t] = (tfQ[t] || 0) + 1;
  const totalQ = qTokens.length;
  const qVec = {};
  for (const [term, count] of Object.entries(tfQ)) {
    qVec[term] = (count / totalQ) * (idf[term] || 0);
  }

  // Skor tiap dokumen
  const scores = tfidfMatrix
    .map((docVec, i) => ({ book: books[i], score: cosineSim(qVec, docVec) }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scores;
}

module.exports = { buildIndex, search };
