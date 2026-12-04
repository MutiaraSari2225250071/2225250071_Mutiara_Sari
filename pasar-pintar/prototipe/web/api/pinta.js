/**
 * Pinta AI: perantara (Vercel Serverless Function) antara aplikasi Pasar Pintar dan Google Gemini.
 * Alamat: /api/pinta (satu domain dengan aplikasi di Vercel).
 *
 * Mengapa perlu perantara?
 *   Kode aplikasi bisa dilihat siapa saja. API key disimpan di Vercel (Environment Variable),
 *   tidak pernah ada di aplikasi atau di GitHub.
 *
 * Pengaturan (Vercel → Project → Settings → Environment Variables):
 *   GEMINI_API_KEY   (WAJIB)     API key dari aistudio.google.com
 *   MODEL            (opsional)  nama model tertentu. Kosong = model Gemini Flash stabil terbaru dipilih otomatis
 *   ALLOWED_ORIGINS  (opsional)  alamat lain yang boleh memakai perantara ini, dipisah koma
 *
 * Aturan AI sama dengan ai-proxy/Code.gs (versi Google Apps Script). Jika aturan diubah, ubah keduanya.
 */

const MODEL_BAWAAN = 'gemini-2.5-flash';
/* Versi GitHub Pages juga boleh memakai perantara ini (selain domain Vercel sendiri) */
const ASAL_BAWAAN = ['https://mutiarasari2225250071.github.io'];
const BATAS_PERMINTAAN = 40;            // per alamat IP ...
const JENDELA_MS = 10 * 60 * 1000;      // ... setiap 10 menit
const jejak = new Map();
let simpananModel = null;               // { daftar: [...], waktu } diingat 6 jam

const PROMPT = {
  petunjuk: 'Kamu adalah Pinta, maskot tas belanja yang ramah di aplikasi Pasar Pintar untuk siswa SMP kelas VII yang belajar Aritmetika Sosial (untung, rugi, persentase, diskon, pajak/PPN, bruto-neto-tara, bunga tunggal).\n' +
    'Aturan:\n' +
    '1. Jawab dalam Bahasa Indonesia yang sederhana, maksimal 3 kalimat pendek.\n' +
    '2. JANGAN PERNAH memberikan jawaban akhir soal. Jangan juga memberikan hasil hitungan langkah yang belum dikerjakan siswa. Beri petunjuk bertahap: ingatkan konsep atau rumus yang relevan, lalu akhiri dengan SATU pertanyaan pancingan.\n' +
    '3. Gunakan konteks soal (Diketahui, Ditanya, langkah). Nilai "benar" pada konteks hanya untuk kamu; jangan menyebutkannya.\n' +
    '4. Jika siswa bertanya apakah isiannya benar, katakan langkah mana yang sudah tepat dan mana yang perlu dicek lagi, tanpa menyebut angka yang benar.\n' +
    '5. Tulis rupiah dengan format Rp1.250.000. Jangan memakai tabel atau judul.\n' +
    '6. Jika pertanyaan tidak berhubungan dengan soal atau matematika, tolak dengan sopan dan ajak kembali ke soal.\n' +
    '7. Jangan meminta atau menyebut data pribadi.\n' +
    '8. Jangan memakai LaTeX atau tanda dolar. Tulis rumus dengan teks biasa, misalnya 25/100 × Rp120.000.',
  kesalahan: 'Kamu adalah Pinta, maskot tas belanja yang ramah di aplikasi Pasar Pintar untuk siswa SMP kelas VII yang belajar Aritmetika Sosial.\n' +
    'Siswa sudah 2 kali salah mengerjakan soal ini, dan pembahasan lengkap sudah ditampilkan di layar.\n' +
    'Tugasmu: bandingkan isian siswa dengan nilai benar di setiap langkah, lalu jelaskan kemungkinan penyebab kesalahannya. Contoh penyebab: salah memilih operasi (menambah/mengurangi), membagi dengan harga jual padahal seharusnya harga beli, lupa atau kelebihan angka nol, menjawab besar potongan padahal yang ditanya harga akhir, memakai bunga setahun untuk beberapa bulan, memakai bruto padahal seharusnya neto.\n' +
    'Aturan:\n' +
    '1. Bahasa Indonesia yang sederhana, maksimal 4 kalimat pendek.\n' +
    '2. Mulai dengan menyebut langkah mana yang keliru dan kemungkinan penyebabnya.\n' +
    '3. Akhiri dengan satu tips singkat agar tidak terulang.\n' +
    '4. Nada menyemangati, jangan menyalahkan.\n' +
    '5. Tulis rupiah dengan format Rp1.250.000. Jangan memakai tabel atau judul.\n' +
    '6. Jika siswa tidak mengisi suatu langkah, katakan bahwa langkah itu belum diisi.\n' +
    '7. Jangan memakai LaTeX atau tanda dolar. Tulis rumus dengan teks biasa, misalnya 25/100 × Rp120.000.'
};

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  /* Hanya aplikasi ini (domain yang sama), GitHub Pages, atau alamat yang diizinkan yang boleh memakai perantara */
  const asal = req.headers.origin || '';
  const izin = ASAL_BAWAAN.concat(String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean));
  let asalHost = '';
  try { asalHost = asal ? new URL(asal).host : ''; } catch (e) { asalHost = '?'; }
  const asalBoleh = !asal || asalHost === req.headers.host || izin.includes(asal);
  if (asal && asalBoleh) {
    res.setHeader('Access-Control-Allow-Origin', asal);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  const kunci = bersihkanKunci(process.env.GEMINI_API_KEY);
  const valid = kunciValid(kunci);

  /* Cek kesehatan: buka /api/pinta di browser. Isi kunci TIDAK ditampilkan. */
  if (req.method === 'GET') {
    let model = ambilModelDiatur() || MODEL_BAWAAN;
    if (valid) { try { model = (await daftarModel(kunci))[0] || model; } catch (e) { model = 'belum bisa dicek'; } }
    return kirim(res, 200, {
      status: valid ? 'ok' : 'belum siap',
      pesan: valid ? 'Pinta AI siap memakai Google Gemini (Vercel)' : (!kunci ? 'Isi GEMINI_API_KEY di Vercel → Settings → Environment Variables, lalu Redeploy.' : (/^gen-lang-client/i.test(kunci) ? 'Yang diisi adalah ID proyek, bukan API key.' : 'GEMINI_API_KEY terlalu pendek atau berisi karakter aneh.')),
      penyedia: 'Google Gemini',
      model: model,
      kunciGemini: !kunci ? 'kosong' : (valid ? 'terisi (' + kunci.length + ' karakter)' : 'format salah')
    });
  }
  if (req.method !== 'POST') return kirim(res, 405, { galat: 'Metode tidak didukung.' });

  if (!asalBoleh) return kirim(res, 403, { galat: 'Asal permintaan tidak diizinkan.' });


  if (!valid) return kirim(res, 500, { galat: 'Layanan AI belum diatur. Coba lagi nanti.' });
  const ip = String(req.headers['x-forwarded-for'] || 'tanpa-ip').split(',')[0].trim();
  if (terlaluSering(ip)) return kirim(res, 429, { galat: 'Pinta sedang istirahat sebentar karena banyak pertanyaan. Coba lagi beberapa menit lagi, ya.' });

  let data;
  try { data = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch (e) { return kirim(res, 400, { galat: 'Data tidak valid.' }); }
  if (!data || typeof data !== 'object') return kirim(res, 400, { galat: 'Data tidak valid.' });
  const jenis = data.jenis === 'kesalahan' ? 'kesalahan' : 'petunjuk';
  const konteks = potong(JSON.stringify(data.konteks || {}), 3000);
  const pertanyaan = potong(String(data.pertanyaan || ''), 300);
  const riwayat = Array.isArray(data.riwayat) ? data.riwayat.slice(-4) : [];

  // Gemini memakai peran "user" dan "model"
  const contents = [{ role: 'user', parts: [{ text: 'Konteks soal (JSON):\n' + konteks }] }];
  for (const r of riwayat) {
    if (!r || typeof r.isi !== 'string') continue;
    tambahPesan(contents, r.peran === 'assistant' ? 'model' : 'user', potong(r.isi, 500));
  }
  tambahPesan(contents, 'user', jenis === 'petunjuk'
    ? 'Pertanyaan siswa: ' + (pertanyaan || 'Aku bingung, bantu aku mulai.')
    : 'Jelaskan kesalahanku pada soal ini.');
  const payload = { systemInstruction: { parts: [{ text: PROMPT[jenis] }] }, contents };

  let h;
  const mulai = Date.now();
  try {
    let daftar = ambilModelDiatur() ? [ambilModelDiatur()] : await daftarModel(kunci);
    if (!daftar.length) daftar = [MODEL_BAWAAN];
    h = await tanyaGemini(kunci, daftar[0], payload);
    if (h.kode === 404 && !ambilModelDiatur()) {        // model dipensiunkan → ambil daftar baru
      simpananModel = null;
      daftar = await daftarModel(kunci);
      if (daftar.length) h = await tanyaGemini(kunci, daftar[0], payload);
    }
    // model sedang penuh (5xx) atau kuota gratisnya habis (429) → coba maksimal 3 model cadangan.
    // Setiap model Gemini punya kuota sendiri, jadi model lain sering masih bisa dipakai.
    for (let c = 1; c < Math.min(daftar.length, 4) && (h.kode >= 500 || h.kode === 429) && !ambilModelDiatur() && Date.now() - mulai < 36000; c++) h = await tanyaGemini(kunci, daftar[c], payload);
  } catch (e) {
    return kirim(res, 502, { galat: 'Layanan AI tidak bisa dihubungi. Coba lagi nanti.' });
  }
  if (h.kode !== 200) {
    let pesan = 'Layanan AI sedang bermasalah (' + h.kode + ').';
    if (/API_KEY_INVALID|API key not valid/i.test(h.isi)) pesan = 'API key Gemini tidak valid.';
    else if (h.kode === 429) return kirim(res, 502, { galat: 'Pinta sedang istirahat karena kuota AI dari Google habis untuk sementara. Ini bukan batas pertanyaanmu. Coba lagi beberapa menit lagi, ya.' });
    else if (h.kode === 404) pesan = 'Model AI tidak ditemukan.';
    else if (h.kode >= 500) pesan = 'Pinta sedang ramai dipakai.';
    return kirim(res, 502, { galat: pesan + ' Coba lagi nanti.' });
  }
  let teks = String(h.teks).trim();
  if (!teks) return kirim(res, 502, { galat: 'Pinta belum menemukan jawaban. Coba tanya dengan kalimat lain.' });
  if (jenis === 'petunjuk') teks = sembunyikanJawaban(teks, data.rahasia);
  return kirim(res, 200, { jawab: teks });
};

/* ---------- Gemini ---------- */
async function tanyaGemini(kunci, model, payload) {
  const setelan = { maxOutputTokens: 300, temperature: 0.4 };
  if (/2\.5-flash/.test(model)) setelan.thinkingConfig = { thinkingBudget: 0 };
  else if (/gemini-[3-9]/.test(model)) { setelan.maxOutputTokens = 1500; setelan.thinkingConfig = { thinkingLevel: 'minimal' }; }   // berpikir seminimal mungkin agar cepat
  let h = await kirimGemini(kunci, model, payload, setelan);
  if (h.kode === 400 && setelan.thinkingConfig && /thinking/i.test(h.isi)) {   // model menolak pengaturan "berpikir"
    delete setelan.thinkingConfig; setelan.maxOutputTokens = 1500;
    h = await kirimGemini(kunci, model, payload, setelan);
  }
  return h;
}
/* Satu model diberi waktu 16 detik. Jika lebih lama, dianggap sibuk (504) agar model cadangan dicoba. */
async function kirimGemini(kunci, model, payload, setelan) {
  let r;
  try {
    r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': kunci },
      body: JSON.stringify({ ...payload, generationConfig: setelan }),
      signal: AbortSignal.timeout(16000)
    });
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) return { kode: 504, isi: 'waktu habis', teks: '' };
    throw e;
  }
  const h = { kode: r.status, isi: await r.text(), teks: '' };
  if (h.kode === 200) {
    const kandidat = (JSON.parse(h.isi).candidates || [])[0] || {};
    for (const b of (kandidat.content && kandidat.content.parts) || []) if (b.text && !b.thought) h.teks += b.text;
  }
  return h;
}
/* Semua model Gemini Flash yang tersedia untuk API key ini, urut dari yang paling diutamakan. Diingat 6 jam. */
async function daftarModel(kunci) {
  if (simpananModel && Date.now() - simpananModel.waktu < 6 * 3600 * 1000) return simpananModel.daftar;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': kunci }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) return [];
  const calon = ((await r.json()).models || []).filter((m) => {
    const nama = String(m.name || '').replace(/^models\//, '');
    return (m.supportedGenerationMethods || []).includes('generateContent') &&
      /^gemini-[\d.]+-flash/.test(nama) && !/image|tts|audio|live|embed|vision|thinking|exp/i.test(nama);
  }).map((m) => String(m.name).replace(/^models\//, ''));
  calon.sort((a, b) => skorModel(b) - skorModel(a));
  simpananModel = { daftar: calon, waktu: Date.now() };
  return calon;
}
/* Model stabil selalu diutamakan dari preview; lalu versi terbaru; Flash diutamakan dari Flash-Lite */
function skorModel(nama) {
  const v = parseFloat((nama.match(/^gemini-([\d.]+)/) || [])[1] || '0');
  return v * 100 - (/preview/.test(nama) ? 10000 : 0) - (/lite/.test(nama) ? 10 : 0) - (/-\d{3}$|\d{2}-\d{2}/.test(nama) ? 1 : 0);
}
function ambilModelDiatur() { return String(process.env.MODEL || '').trim(); }

/* ---------- pembantu ---------- */
function kirim(res, status, isi) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(isi));
}
function kunciValid(k) { return /^[0-9A-Za-z._\-]{20,}$/.test(k) && !/^gen-lang-client/i.test(k); }
function tambahPesan(contents, peran, teks) {
  const akhir = contents[contents.length - 1];
  if (akhir && akhir.role === peran) akhir.parts[0].text += '\n' + teks;
  else contents.push({ role: peran, parts: [{ text: teks }] });
}
function potong(s, n) { return s.length > n ? s.slice(0, n) : s; }
function bersihkanKunci(k) {
  let s = String(k || '').trim();
  for (let i = 0; i < 3; i++) s = s.replace(/^["'`]+|["'`]+$/g, '').trim();
  return s.replace(/\s+/g, '');
}
function terlaluSering(ip) {
  const kini = Date.now();
  const daftar = (jejak.get(ip) || []).filter((t) => kini - t < JENDELA_MS);
  daftar.push(kini);
  jejak.set(ip, daftar);
  return daftar.length > BATAS_PERMINTAAN;
}
function grp(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function lolos(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
/* Lapisan pengaman: jika AI tetap menyebut jawaban akhir, angka itu disembunyikan */
function sembunyikanJawaban(teks, rahasia) {
  if (!Array.isArray(rahasia)) return teks;
  for (const n of rahasia) {
    if (typeof n !== 'number' || !isFinite(n)) continue;
    const bentuk = [];
    if (Number.isInteger(n) && n >= 1000) bentuk.push(grp(n), String(n));
    else {
      const k = String(n).replace('.', ',');
      bentuk.push(k + ' ?%', k + ' persen', k + ' kg', String(n) + ' ?%');
    }
    for (const b of bentuk) {
      const re = new RegExp('(Rp ?)?(?<![\\d.,])' + lolos(b).replace(' \\?', ' ?') + '(?![\\d])', 'gi');
      teks = teks.replace(re, '…');
    }
  }
  return teks;
}
