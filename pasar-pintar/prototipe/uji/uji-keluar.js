/* Uji menu Keluar / Ganti nama */
(function(){
  var log = [], gagal = 0;
  function L(s){ log.push(s); } function F(s){ gagal++; log.push('GAGAL: '+s); }
  window.addEventListener('error', function(e){ F('ERROR JS: '+e.message); });
  function q(s){ return document.querySelector(s); }
  function cl(act,arg){ var s='[data-act="'+act+'"]'+(arg!=null?'[data-arg="'+arg+'"]':''); var el=q(s); if(!el) throw new Error('tidak ada '+s); el.click(); }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms||80); }); }
  function judul(){ var h = q('.top-t h1'); return h ? h.textContent : ''; }
  function isiNama(v){ var el = q('#nama'); el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); }
  async function jalan(){
    try{
      var S = window.__S;
      /* layar pembuka */
      var p = q(".pembuka");
      (p && p.querySelector(".maskot") && /Math Market/.test(p.textContent)) ? L("Layar pembuka tampil dengan gambar troli") : F("layar pembuka tidak tampil");
      await wait(2600);
      !q(".pembuka") ? L("Layar pembuka hilang sendiri") : F("layar pembuka tidak hilang");
      /* progres palsu agar terlihat apakah tetap atau terhapus */
      S.stats.benar = 7; S.stats.dijawab = 9; S.stats.modul.M0 = {benar:4,total:4}; localStorage.setItem('pp_stats', JSON.stringify(S.stats));
      cl('go','beranda'); await wait();
      /* suasana supermarket hanya di layar menu */
      var menu = ['beranda','belajar','literasi','pasar','rapor'].filter(function(r){ cl('go',r); return q('.adegan') && document.body.classList.contains('toko'); });
      menu.length===5 ? L('Suasana supermarket tampil di 5 layar menu') : F('suasana hanya di: '+menu.join(','));
      var polos = [['belajar','bukaModul'],['literasi','bukaLit'],['pasar','bukaMisi']].filter(function(x){ location.hash=x[0]; S.route=x[0]; S.mOpen=S.litOpen=S.pasarOpen=false; window.__gambar(); cl(x[1]); return !q('.adegan') && !document.body.classList.contains('toko'); });
      polos.length===3 ? L('Latar kembali polos di materi, literasi, dan misi') : F('latar tidak polos, hanya: '+polos.join(' '));
      S.mOpen=S.litOpen=S.pasarOpen=false; S.cur=null; S.route='beranda'; location.hash='beranda'; window.__gambar(); await wait(200);
      /Penguji/.test(judul()) ? L('Beranda menyapa "'+judul()+'"') : F('judul beranda: '+judul());
      var t = q('.top [data-act="keluarTanya"]'); t && t.getAttribute('aria-label') ? L('Tombol Keluar ada di kanan atas beranda') : F('tombol keluar beranda tidak ada');
      cl('keluarTanya'); await wait();
      (q('.lembar') && /Keluar dari Penguji/.test(q('.lembar').textContent) && q('[data-act="keluarGantiNama"]') && q('[data-act="keluarBaru"]')) ? L('Panel Keluar terbuka dengan 2 pilihan: Ganti nama / Keluar dan hapus progres') : F('panel keluar');
      cl('keluarBatal'); await wait();
      (!q('.lembar') && /Penguji/.test(judul())) ? L('Batal: panel tertutup, tetap masuk') : F('batal');
      /* Ganti nama, lalu batal */
      cl('keluarTanya'); await wait(); cl('keluarGantiNama'); await wait();
      (/Ganti nama/.test(judul()) && q('#nama') && q('#nama').value==='Penguji') ? L('Layar Ganti nama terbuka, nama lama sudah terisi') : F('layar ganti nama: '+judul());
      cl('gantiNamaBatal'); await wait();
      (/Penguji/.test(judul())) ? L('Batal ganti nama: nama lama kembali') : F('batal ganti nama: '+judul());
      /* Ganti nama sungguhan */
      cl('keluarTanya'); await wait(); cl('keluarGantiNama'); await wait();
      isiNama('Budi'); cl('mulaiNama'); await wait();
      (/Halo, Budi!/.test(judul()) && JSON.parse(localStorage.getItem('pp_nama'))==='Budi') ? L('Nama berganti menjadi Budi dan tersimpan') : F('ganti nama: '+judul());
      (S.stats.benar===7 && S.stats.modul.M0) ? L('Progres tetap ada setelah ganti nama (7 soal benar, M0 selesai)') : F('progres hilang setelah ganti nama');
      /* Dari Rapor */
      cl('go','rapor'); await wait(200);
      (q('[data-act="keluarTanya"]') && /Masuk sebagai Budi/.test(q('.wrap').textContent)) ? L('Kartu Akun di Rapor: "Masuk sebagai Budi"') : F('kartu akun rapor');
      cl('keluarTanya'); await wait();
      q('.lembar') ? L('Panel Keluar bisa dibuka dari Rapor') : F('panel dari rapor');
      cl('keluarBaru'); await wait(250);
      (q('#nama') && /Math Market/.test(judul()) && !q('[data-act="gantiNamaBatal"]')) ? L('Keluar sebagai siswa baru: kembali ke layar awal isi nama') : F('layar awal: '+judul());
      (localStorage.getItem('pp_nama')===null && S.stats.benar===0 && !S.stats.modul.M0) ? L('Nama dan progres lama terhapus') : F('data lama masih ada: '+localStorage.getItem('pp_nama')+' '+S.stats.benar);
      isiNama('Citra'); cl('mulaiNama'); await wait(250);
      (/Halo, Citra!/.test(judul()) && location.hash!=='#rapor') ? L('Siswa baru "Citra" masuk ke beranda') : F('siswa baru: '+judul()+' '+location.hash);
      (/0 dari 0 soal benar/.test(q('.wrap').textContent)) ? L('Beranda siswa baru mulai dari nol') : F('progres siswa baru tidak nol');
      (document.documentElement.scrollWidth <= window.innerWidth + 1) ? L('Tidak ada gulir horizontal') : F('gulir horizontal');
    }catch(e){ F('BERHENTI: '+e.message); }
    document.title = 'HASIL ' + (gagal ? gagal+' MASALAH' : 'SEMUA LULUS') + ' || ' + log.join(' || ');
  }
  window.addEventListener('load', function(){ setTimeout(jalan, 150); });
})();
