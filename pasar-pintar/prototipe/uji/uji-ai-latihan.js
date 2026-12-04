(function(){
  var log = [], gagal = 0, kiriman = [], modeGalat = false;
  function L(s){ log.push(s); } function F(s){ gagal++; log.push('GAGAL: '+s); }
  window.addEventListener('error', function(e){ F('ERROR JS: '+e.message); });
  /* Worker palsu */
  window.fetch = function(url, opt){
    var b = JSON.parse(opt.body); b.__tipe = opt.headers['Content-Type']; kiriman.push(b);
    if(modeGalat) return Promise.resolve(new Response(JSON.stringify({galat:'Jatah AI gratis sudah habis. Coba lagi nanti.'}), {status:200}));
    var t = b.jenis==='kesalahan' ? 'Di langkah 2 kamu menulis 7, padahal harga akhir = harga awal − potongan.' : 'Coba lihat lagi **Diketahui**: berapa diskonnya? Lalu hitung potongannya dulu.';
    return new Promise(function(res){ setTimeout(function(){ res(new Response(JSON.stringify({jawab:t}), {status:200})); }, 150); });
  };
  function q(s){ return document.querySelector(s); }
  function cl(act,arg){ var s='[data-act="'+act+'"]'+(arg!=null?'[data-arg="'+arg+'"]':''); var el=q(s); if(!el) throw new Error('tidak ada '+s); if(el.disabled) throw new Error('nonaktif '+s); el.click(); }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms||60); }); }
  async function jalan(){
    try{
      if(q('[data-act="lewatiNama"]')) cl('lewatiNama');
      location.hash='belajar'; await wait(100);
      cl('bukaModul','M4'); await wait(); cl('keLatihan'); await wait();
      (q('.fab') && /soal ini/.test(q('.fab').getAttribute('aria-label'))) ? L('Tombol "Tanya Pinta" di layar soal menjawab tentang soal ini') : F('tombol Tanya Pinta tidak ada');
      cl('aiBuka'); await wait();
      q('.lembar') ? L('Panel Tanya Pinta terbuka') : F('panel tidak terbuka');
      cl('aiCepat','0'); await wait(30);
      q('.memuat') ? L('Status "Pinta sedang berpikir…" tampil') : F('status memuat tidak tampil');
      await wait(400);
      var g = document.querySelectorAll('.gelembung.pinta');
      (g.length && /Diketahui/.test(g[g.length-1].textContent) && g[g.length-1].querySelector('b')) ? L('Jawaban Pinta tampil (teks tebal diformat)') : F('jawaban Pinta tidak tampil');
      /Sisa 4/.test(q('.lembar').textContent) ? L('Sisa pertanyaan berkurang menjadi 4') : F('sisa pertanyaan');
      var inp = q('#ai-teks'); inp.value = 'Kenapa harus dikurangi?'; inp.dispatchEvent(new Event('input',{bubbles:true}));
      cl('aiKirimTeks'); await wait(450);
      (document.querySelectorAll('.gelembung.siswa').length===2) ? L('Pertanyaan ketik sendiri terkirim') : F('pertanyaan ketik tidak terkirim');
      var b = kiriman[kiriman.length-1];
      (b.riwayat.length===2 && b.konteks.langkah.length===2 && b.rahasia.length===1) ? L('Data terkirim: konteks soal, 2 riwayat obrolan, jawaban akhir hanya sebagai "rahasia"') : F('isi kiriman: '+JSON.stringify(b).slice(0,200));
      (kiriman[0].__tipe==='text/plain;charset=utf-8' ? L('Dikirim sebagai text/plain (cocok dengan Apps Script)') : F('tipe kiriman: '+kiriman[0].__tipe)), JSON.stringify(kiriman).indexOf('Penguji')<0 && JSON.stringify(kiriman).indexOf('pp_')<0 ? L('Nama siswa TIDAK ikut terkirim') : F('nama siswa ikut terkirim!');
      modeGalat = true; cl('aiCepat','1'); await wait(200);
      (q('.ai-galat') && /Jatah AI gratis/.test(q('.ai-galat').textContent) && /Sisa 3/.test(q('.lembar').textContent)) ? L('Pesan galat tampil, kuota pertanyaan dikembalikan') : F('penanganan galat');
      modeGalat = false;
      cl('aiTutup'); await wait();
      !q('.lembar') ? L('Panel bisa ditutup') : F('panel tidak tertutup');
      /* Jalur salah 2 kali → Jelaskan kesalahanku */
      var S = window.__S, m = S.mods[S.cur], s = m.soal[m.i];
      Array.prototype.slice.call(document.querySelectorAll('[data-act="tap"]')).map(function(x){return x.getAttribute('data-arg');}).forEach(function(a){ cl('tap',a); });
      cl('ditanya', s.ditanya.benar); cl('periksaDitanya'); cl('lanjutPahami'); await wait();
      cl('operasi', s.op.opsi.filter(function(o){return o[2];})[0][0]); cl('periksaOperasi'); cl('lanjutHitung'); await wait();
      for(var t=0;t<2;t++){ s.f.forEach(function(f){ cl('focus',f.key); cl('key','7'); }); cl('kpGo'); await wait(); }
      (q('.fab') && /materi/.test(q('.fab').getAttribute('aria-label'))) ? L('Di layar pembahasan, tombol Tanya Pinta tetap ada untuk tanya materi umum') : F('FAB pembahasan: '+(q('.fab') && q('.fab').getAttribute('aria-label')));
      cl('jelaskanSalah'); await wait(450);
      var kart = Array.prototype.slice.call(document.querySelectorAll('.card')).filter(function(c){ return /Kenapa jawabanku salah/.test(c.textContent); })[0];
      (kart && /langkah 2/.test(kart.textContent)) ? L('"Jelaskan kesalahanku" menampilkan penjelasan Pinta') : F('jelaskan kesalahan tidak tampil');
      var bk = kiriman[kiriman.length-1];
      (bk.jenis==='kesalahan' && bk.konteks.langkah[1].isianSiswa==='77') ? L('Isian siswa yang salah (77) ikut dikirim untuk dianalisis') : F('isian siswa: '+JSON.stringify(bk.konteks.langkah));
      var lx = window.__fmtAI('Ingat, $\\frac{25}{100} \\times \\text{Rp}120.000$. Berapa?');
      (lx === 'Ingat, 25/100 × Rp120.000. Berapa?') ? L('Rumus LaTeX dari AI diubah ke teks biasa → "' + lx + '"') : F('latex: ' + lx);
      L('Statistik AI: '+JSON.stringify(S.stats.ai));
    }catch(e){ F('BERHENTI: '+e.message); }
    document.title = 'HASIL ' + (gagal ? gagal+' MASALAH' : 'SEMUA LULUS') + ' || ' + log.join(' || ');
  }
  window.addEventListener('load', function(){ setTimeout(jalan, 150); });
})();
