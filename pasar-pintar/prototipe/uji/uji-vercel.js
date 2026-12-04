/* Uji perantara Vercel (web/api/pinta.js) dengan Gemini tiruan. Dijalankan oleh jalankan-uji.ps1. */
(async function(){
  var log = [], gagal = 0;
  function L(s){ log.push(s); } function F(s){ gagal++; log.push('GAGAL: '+s); }
  var handler = window.module.exports;
  var KUNCI = 'AIzaSyA1234567890abcdefghijklmnopqrstuv';
  var DAFTAR = ['gemini-2.5-flash','gemini-3.0-flash','gemini-3.0-flash-lite','gemini-3.5-flash-preview','gemini-3.0-flash-image','gemini-3.0-pro'];
  var dipanggil = [], terakhir = null, kuota = [], lambat = [], sibuk = [], pensiun = [], balas = 'Coba hitung potongannya dulu: 25% dari harga awal. Hasil akhirnya Rp90.000 kok. Berapa potongannya?', kodeBalas = 200, daftarDiminta = 0;
  window.fetch = function(url, opt){
    if (/\/models\?/.test(url)) { daftarDiminta++; return Promise.resolve(new Response(JSON.stringify({models: DAFTAR.map(function(n){ return {name:'models/'+n, supportedGenerationMethods:['generateContent']}; })}), {status:200})); }
    var nm = url.match(/models\/([^:]+):/)[1]; dipanggil.push(nm);
    terakhir = {url:url, opt:opt, body:JSON.parse(opt.body)};
    if (kuota.indexOf(nm) >= 0) return Promise.resolve(new Response('{"error":{"code":429}}', {status:429}));
    if (lambat.indexOf(nm) >= 0) { var e = new Error('timeout'); e.name = 'TimeoutError'; return Promise.reject(e); }
    if (sibuk.indexOf(nm) >= 0) return Promise.resolve(new Response('{"error":{"code":503}}', {status:503}));
    if (pensiun.indexOf(nm) >= 0) return Promise.resolve(new Response('{"error":{"code":404}}', {status:404}));
    if (kodeBalas !== 200) return Promise.resolve(new Response(kodeBalas===400 ? '{"error":{"message":"API key not valid","details":[{"reason":"API_KEY_INVALID"}]}}' : '{}', {status:kodeBalas}));
    return Promise.resolve(new Response(JSON.stringify({candidates:[{content:{parts:[{text:balas}]}}]}), {status:200}));
  };
  function panggil(method, body, origin, ip){
    return new Promise(function(selesai){
      var headers = {host:'pasar-pintar.vercel.app', 'x-forwarded-for': ip || '1.1.1.1'}; if (origin) headers.origin = origin;
      var res = {statusCode:200, h:{}, setHeader:function(k,v){ this.h[k.toLowerCase()]=v; }, end:function(t){ selesai({status:this.statusCode, h:this.h, j:JSON.parse(t)}); }};
      handler({method:method, headers:headers, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))}, res);
    });
  }
  var ASAL = 'https://pasar-pintar.vercel.app';
  var konteks = {modul:'M4 Diskon', soal:'Harga awal Rp120.000, diskon 25%.', langkah:[{no:1,nama:'Potongan',benar:30000},{no:2,nama:'Harga akhir',benar:90000}]};
  try{
    var r = await panggil('GET');
    (r.j.status==='belum siap' && r.j.kunciGemini==='kosong') ? L('Tanpa kunci: status "belum siap" dengan petunjuk') : F('GET kosong '+JSON.stringify(r.j));
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===500 && dipanggil.length===0) ? L('Tanpa kunci: ditolak, Gemini tidak dipanggil') : F('tanpa kunci '+r.status);
    process.env.GEMINI_API_KEY = '  "'+KUNCI+'"\n';
    r = await panggil('GET');
    (r.j.status==='ok' && r.j.model==='gemini-3.0-flash' && JSON.stringify(r.j).indexOf(KUNCI)<0 && r.h['cache-control']==='no-store') ? L('Cek kesehatan ok, model stabil terbaru dipilih ('+r.j.model+'), kunci tidak ditampilkan') : F('GET ok '+JSON.stringify(r.j));
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, 'https://situs-lain.com');
    (r.status===403 && !r.h['access-control-allow-origin']) ? L('Permintaan dari situs lain ditolak (403), tanpa izin CORS') : F('asal lain '+r.status);
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks, pertanyaan:'Apa itu diskon?'}, 'https://mutiarasari2225250071.github.io');
    (r.status===200 && r.h['access-control-allow-origin']==='https://mutiarasari2225250071.github.io') ? L('Versi GitHub Pages boleh memakai perantara Vercel (CORS diizinkan)') : F('github pages '+r.status+' '+JSON.stringify(r.h));
    var opsi = await new Promise(function(ok){ var res = {statusCode:200, h:{}, setHeader:function(k,v){ this.h[k.toLowerCase()]=v; }, end:function(){ ok(this); }}; handler({method:'OPTIONS', headers:{host:'pasar-pintar.vercel.app', origin:'https://mutiarasari2225250071.github.io'}}, res); });
    (opsi.statusCode===204 && /POST/.test(opsi.h['access-control-allow-methods'])) ? L('Permintaan OPTIONS (preflight) dijawab 204') : F('options '+opsi.statusCode);
    r = await panggil('POST', '{"jenis":"petunjuk","konteks":'+JSON.stringify(konteks)+',"pertanyaan":"Aku bingung","rahasia":[90000],"riwayat":[{"peran":"user","isi":"halo"},{"peran":"assistant","isi":"Hai"},{"peran":"user","isi":"tolong"}]}', ASAL);
    (r.status===200 && r.j.jawab && !/90\.000/.test(r.j.jawab)) ? L('Data text/plain dibaca, jawaban akhir disembunyikan → "'+r.j.jawab+'"') : F('petunjuk '+r.status+' '+JSON.stringify(r.j));
    (terakhir.opt.headers['x-goog-api-key']===KUNCI && /JANGAN PERNAH/.test(terakhir.body.systemInstruction.parts[0].text) && /LaTeX/.test(terakhir.body.systemInstruction.parts[0].text)) ? L('Gemini dipanggil dengan kunci bersih dari Environment Variable dan aturan AI') : F('panggilan');
    var peran = terakhir.body.contents.map(function(c){ return c.role; }).join(',');
    peran==='user,model,user' ? L('Peran obrolan dikonversi ke user/model ('+peran+')') : F('peran '+peran);
    (terakhir.body.generationConfig.thinkingConfig.thinkingLevel==='minimal') ? L('Model Gemini 3: mode berpikir minimal (agar cepat)') : F('config');
    balas = 'Di langkah 2 kamu menambahkan potongan, padahal harus dikurangi.';
    r = await panggil('POST', {jenis:'kesalahan', konteks:konteks}, ASAL);
    (r.status===200 && /langkah 2/.test(r.j.jawab) && /Siswa sudah 2 kali salah/.test(terakhir.body.systemInstruction.parts[0].text)) ? L('Mode "jelaskan kesalahan" berjalan') : F('kesalahan');
    balas = 'Persennya 25 %, coba cek lagi.';
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks, rahasia:[25]}, ASAL);
    /25 ?%/.test(r.j.jawab) ? F('persen bocor') : L('Jawaban persen disembunyikan');
    balas = 'Coba ingat rumus potongan.';
    sibuk = ['gemini-3.0-flash']; dipanggil = [];
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===200 && dipanggil.join(',')==='gemini-3.0-flash,gemini-3.0-flash-lite') ? L('Model sibuk (503) → model cadangan ('+dipanggil.join(' → ')+')') : F('cadangan '+dipanggil.join(','));
    sibuk = []; lambat = ['gemini-3.0-flash']; dipanggil = [];
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===200 && dipanggil.join(',')==='gemini-3.0-flash,gemini-3.0-flash-lite') ? L('Model terlalu lama (lebih dari 16 detik) → model cadangan ('+dipanggil.join(' → ')+')') : F('lambat '+r.status+' '+dipanggil.join(','));
    lambat = [];
    sibuk = DAFTAR.slice(); dipanggil = [];
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===502 && /ramai dipakai/.test(r.j.galat) && dipanggil.length===4) ? L('Semua sibuk → maksimal 4 percobaan, pesan "'+r.j.galat+'"') : F('semua sibuk '+dipanggil.length+' '+JSON.stringify(r.j));
    sibuk = []; pensiun = ['gemini-3.0-flash']; DAFTAR = DAFTAR.filter(function(n){ return n!=='gemini-3.0-flash'; }); var n0 = daftarDiminta; dipanggil = [];
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===200 && daftarDiminta===n0+1 && dipanggil[dipanggil.length-1]==='gemini-3.0-flash-lite') ? L('Model dipensiunkan (404) → daftar model diambil ulang, pindah ke '+dipanggil[dipanggil.length-1]) : F('pensiun '+dipanggil.join(',')+' '+daftarDiminta);
    pensiun = []; kuota = ['gemini-3.0-flash-lite']; dipanggil = [];
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (r.status===200 && dipanggil.length===2 && dipanggil[0]==='gemini-3.0-flash-lite') ? L('Kuota model habis (429) → model cadangan ('+dipanggil.join(' → ')+')') : F('kuota cadangan '+dipanggil.join(',')+' '+JSON.stringify(r.j));
    kuota = []; kodeBalas = 400;
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    /API key Gemini tidak valid/.test(r.j.galat) ? L('Kunci ditolak Google → pesan jelas') : F('400');
    kodeBalas = 429;
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL);
    (/kuota AI dari Google/.test(r.j.galat) && /bukan batas pertanyaanmu/.test(r.j.galat)) ? L('Kuota habis di semua model → pesan jelas, bukan batas pertanyaan siswa') : F('429 '+r.j.galat);
    kodeBalas = 200;
    r = await panggil('POST', 'bukan json', ASAL);
    r.status===400 ? L('Data rusak ditolak (400)') : F('json rusak '+r.status);
    r = await panggil('PUT', {}, ASAL);
    r.status===405 ? L('Metode lain ditolak (405)') : F('405');
    var kena = 0;
    for (var i=0;i<45;i++){ r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL, '9.9.9.9'); if (r.status===429) kena++; }
    kena===5 ? L('Batas 40 permintaan / 10 menit per IP berjalan') : F('batas '+kena);
    r = await panggil('POST', {jenis:'petunjuk', konteks:konteks}, ASAL, '8.8.8.8');
    r.status===200 ? L('Pengguna lain (IP lain) tidak ikut terblokir') : F('ip lain');
  }catch(e){ F('BERHENTI: '+e.message); }
  var pre = document.createElement('pre'); pre.id = 'hasil-uji';
  pre.textContent = (gagal ? 'HASIL: '+gagal+' MASALAH' : 'HASIL: SEMUA LULUS')+'\n'+log.join('\n');
  document.body.appendChild(pre);
})();
