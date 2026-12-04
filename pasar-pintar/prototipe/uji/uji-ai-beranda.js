(function(){
  var log = [], gagal = 0, kiriman = [];
  function L(s){ log.push(s); } function F(s){ gagal++; log.push('GAGAL: '+s); }
  window.addEventListener('error', function(e){ F('ERROR JS: '+e.message); });
  window.fetch = function(url, opt){
    var b = JSON.parse(opt.body); kiriman.push(b);
    return new Promise(function(res){ setTimeout(function(){ res(new Response(JSON.stringify({jawab:'Untung terjadi jika harga jual lebih besar dari harga beli. Coba: beli Rp10.000, jual Rp12.000, untung atau rugi?'}), {status:200})); }, 120); });
  };
  function q(s){ return document.querySelector(s); }
  function cl(act,arg){ var s='[data-act="'+act+'"]'+(arg!=null?'[data-arg="'+arg+'"]':''); var el=q(s); if(!el) throw new Error('tidak ada '+s); el.click(); }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms||60); }); }
  async function jalan(){
    try{
      var t = q('.fab'), nv = q('.bnav');
      (t && /Tanya Pinta/.test(t.textContent)) ? L('Tombol mengambang "Tanya Pinta" tampil di beranda') : F('tombol AI tidak ada di beranda');
      var r = t.getBoundingClientRect(), rn = nv.getBoundingClientRect();
      (r.right <= window.innerWidth + 1 && r.right > window.innerWidth - 40 && r.bottom <= rn.top) ? L('Posisi kanan bawah, tepat di atas menu navigasi (jarak '+Math.round(rn.top - r.bottom)+'px)') : F('posisi FAB: kanan '+r.right+' bawah '+r.bottom+' nav '+rn.top);
      !q('.tile-ai') ? L('Kartu AI lama di beranda sudah tidak ada (tidak dobel)') : F('kartu AI masih ada');
      for (var rt of ['belajar','pasar','rapor','literasi']) { location.hash = rt; await wait(150); if(!q('.fab') || !q('.bnav')) F('tombol AI/navigasi tidak ada di layar '+rt); else if(q('.fab').getBoundingClientRect().bottom > q('.bnav').getBoundingClientRect().top) F('tombol AI menutupi navigasi di '+rt); }
      L('Tombol Tanya Pinta ada di layar Belajar, Pasar, Rapor, dan daftar Literasi');
      /* Disembunyikan saat mengerjakan tantangan literasi dan misi pasar */
      location.hash = 'literasi'; await wait(150);
      var bl = q('[data-act="bukaLit"]:not([disabled])');
      if(!bl) F('tidak ada tantangan literasi yang bisa dibuka'); else { bl.click(); await wait(); }
      (window.__S.litOpen && !q('.fab')) ? L('Saat mengerjakan Tantangan Literasi: tombol Tanya Pinta disembunyikan') : F('tombol AI masih ada di tantangan literasi');
      cl('tutupLit'); await wait();
      q('.fab') ? L('Kembali ke daftar Literasi: tombol muncul lagi') : F('tombol tidak kembali di daftar literasi');
      location.hash = 'pasar'; await wait(150);
      var bm = q('[data-act="bukaMisi"]:not([disabled])');
      if(!bm) F('tidak ada misi yang bisa dibuka'); else { bm.click(); await wait(); }
      (window.__S.pasarOpen && !q('.fab')) ? L('Saat mengerjakan misi Pasar Pintar: tombol Tanya Pinta disembunyikan') : F('tombol AI masih ada di misi pasar');
      cl('tutupMisi'); await wait();
      q('.fab') ? L('Kembali ke daftar misi: tombol muncul lagi') : F('tombol tidak kembali di daftar misi');
      location.hash = 'beranda'; await wait(150);
      cl('aiBuka'); await wait();
      (q('.lembar') && /Sisa 10 pertanyaan/.test(q('.lembar').textContent) && /bruto, neto/.test(q('.lembar').textContent)) ? L('Panel obrolan umum terbuka: 10 pertanyaan, pertanyaan cepat tentang materi') : F('panel umum: '+(q('.lembar')&&q('.lembar').textContent));
      cl('aiCepat','0'); await wait(30);
      /berpikir/.test(q('.lembar').textContent) ? L('Status memuat tampil') : F('memuat');
      await wait(300);
      var g = document.querySelectorAll('.gelembung.pinta'); (g.length && /harga jual/.test(g[g.length-1].textContent)) ? L('Jawaban Pinta tampil di beranda') : F('jawaban');
      var b = kiriman[0];
      (b && /^Umum/.test(b.konteks.modul) && b.rahasia.length===0 && b.pertanyaan==='Apa bedanya untung dan rugi?') ? L('Dikirim dengan konteks umum, tanpa soal & tanpa "rahasia"') : F('kiriman: '+JSON.stringify(b));
      JSON.stringify(kiriman).indexOf('Penguji')<0 ? L('Nama siswa TIDAK ikut terkirim') : F('nama terkirim');
      var inp = q('#ai-teks'); inp.value = 'Kalau PPN itu apa?'; inp.dispatchEvent(new Event('input',{bubbles:true}));
      cl('aiKirimTeks'); await wait(300);
      (kiriman.length===2 && kiriman[1].riwayat.length===2 && /Sisa 8/.test(q('.lembar').textContent)) ? L('Pertanyaan ketik sendiri terkirim, riwayat ikut, sisa jadi 8') : F('ketik: '+kiriman.length);
      cl('aiTutup'); await wait();
      !q('.lembar') ? L('Panel bisa ditutup') : F('tidak tertutup');
      cl('aiBuka'); await wait();
      document.querySelectorAll('.gelembung.siswa').length===2 ? L('Obrolan tersimpan saat dibuka lagi') : F('obrolan hilang');
      cl('go','belajar'); await wait();
      (!q('.lembar') && q('.fab')) ? L('Pindah ke menu Belajar: panel tertutup, tombol tetap ada') : F('panel tetap terbuka');
      cl('bukaModul','M0'); await wait();
      L('Statistik AI: '+JSON.stringify(window.__S.stats.ai));
    }catch(e){ F('BERHENTI: '+e.message); }
    document.title = 'HASIL ' + (gagal ? gagal+' MASALAH' : 'SEMUA LULUS') + ' || ' + log.join(' || ');
  }
  window.addEventListener('load', function(){ setTimeout(jalan, 150); });
})();
