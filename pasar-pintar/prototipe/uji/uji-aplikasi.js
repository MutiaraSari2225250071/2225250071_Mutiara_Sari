(function(){
var log = [], gagal = 0, lebar = {}, cekLayar = 0, ungkap = 0;
function L(s){ log.push(s); }
function F(s){ gagal++; log.push('GAGAL: '+s); }
window.addEventListener('error', function(e){ F('ERROR JS: '+e.message+' baris '+e.lineno); });
function q(s){ return document.querySelector(s); }
function qa(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function layar(){ var h=q('.top h1'); return h?h.textContent:'?'; }
function cl(act,arg){
  var s='[data-act="'+act+'"]'+(arg!=null?'[data-arg="'+arg+'"]':'');
  var el=q(s); if(!el) throw new Error('tombol tidak ada '+s+' | layar: '+layar()+' | umpan balik: '+((q('.fb')||{}).textContent||'-'));
  if(el.disabled) throw new Error('tombol nonaktif '+s+' | layar: '+layar());
  el.click();
  var sw=document.documentElement.scrollWidth, iw=window.innerWidth;
  if(sw>iw+1){ var key=layar(); if(!lebar[key]){ lebar[key]=1; F('halaman melebar di layar "'+key+'": '+sw+'px > '+iw+'px'); } } else cekLayar++;
}
function wait(ms){ return new Promise(function(r){ setTimeout(r, ms||40); }); }
function ketik(str){ str=String(str); for(var i=0;i<str.length;i++) cl('key', str[i]); }
function teks(j, unit){ return unit==='persen' ? String(j).replace('.',',') : String(j); }

/* ---------- 1. Generator soal semua modul ---------- */
function ujiGenerator(){
  var M = window.__MODUL, lvls=[1,1,2,2];
  Object.keys(M).forEach(function(k){
    var n=0, contoh={};
    for(var rep=0; rep<150; rep++){
      for(var i=0;i<4;i++){
        var s = M[k].buat(lvls[i], i); n++;
        var t = JSON.stringify(s, function(key,v){ return typeof v==='function'?undefined:v; });
        if(/NaN|undefined|Infinity/.test(t)) F(k+' soal berisi NaN/undefined: '+t.slice(0,160));
        s.f.forEach(function(f){
          if(typeof f.jawab!=='number' || !isFinite(f.jawab)) F(k+' jawaban bukan angka '+f.key);
          if(f.unit!=='persen' && Math.round(f.jawab)!==f.jawab) F(k+' jawaban tidak bulat: '+f.jawab+' '+s.id);
          if(f.jawab<=0) F(k+' jawaban <= 0: '+f.jawab+' '+s.id);
        });
        if(s.chips){
          Object.keys(s.chips).forEach(function(c){ if(s.chips[c] && s.kal.join(' ').indexOf('{{'+c+'}}')<0) F(k+' chip '+c+' tidak ada di kalimat '+s.id); });
          s.kal.forEach(function(x){ (x.match(/\{\{(\w+)\}\}/g)||[]).forEach(function(m){ if(!s.chips[m.slice(2,-2)]) F(k+' kalimat merujuk chip kosong '+m); }); });
        }
        if(s.ditanya && !s.ditanya.opsi.some(function(o){return o[0]===s.ditanya.benar;})) F(k+' ditanya.benar tidak ada di opsi');
        if(s.op && s.op.opsi.filter(function(o){return o[2];}).length!==1) F(k+' operasi tidak punya tepat 1 jawaban benar');
        if(s.cek.opsi.filter(function(o){return o[1];}).length!==1) F(k+' cek tidak punya tepat 1 jawaban benar');
        var key = lvls[i]+'-'+i;
        if(!contoh[key]) contoh[key] = (s.kal?s.kal.join(' ').replace(/\{\{(\w+)\}\}/g,function(_,c){return s.chips[c].teks;}):s.tanya)+'  →  '+s.f.map(function(f){return f.label+'='+f.jawab;}).join(', ');
      }
    }
    L(k+': '+n+' soal diperiksa.');
    if(k==='M6' || k==='M7') Object.keys(contoh).forEach(function(c){ L('   contoh L'+c+': '+contoh[c]); });
  });
}

/* ---------- 2. Alur modul ---------- */
var RUMP = {M0:'20000',M1:'20000',M2:'25',M3:'257600',M4:'90000',M5:'165000',M6:'24',M7:'2100000'};
async function soal(k, idx, benar){
  var S = window.__S, m = S.mods[S.cur], s = m.soal[m.i];
  if(q('[data-act="tap"]')){
    qa('[data-act="tap"]').map(function(b){return b.getAttribute('data-arg');}).forEach(function(a){ cl('tap',a); });
    if(s.ditanya){
      var salahDt = s.ditanya.opsi.filter(function(o){return o[0]!==s.ditanya.benar;});
      cl('ditanya', salahDt[0][0]);
      if(q('.opt.no') || q('.fb.no')) F(k+' pilihan ditanya langsung diberi tahu salah sebelum Periksa');
      if(idx===1){
        cl('periksaDitanya'); if(!q('.fb.no')) F(k+' ditanya salah tidak ditolak setelah Periksa');
        if(!q('[data-act="periksaDitanya"]').disabled) F(k+' Periksa tidak nonaktif setelah salah');
        cl('ditanya', salahDt[1][0]); cl('periksaDitanya');
        if(!q('.opt.ok') || q('[data-act="lanjutPahami"]').disabled) F(k+' jawaban tepat tidak ditunjukkan setelah 2 kali salah'); else ungkap++;
      } else { cl('ditanya', s.ditanya.benar); cl('periksaDitanya'); if(!q('.fb.ok')) F(k+' ditanya benar ditolak'); }
    }
    cl('lanjutPahami'); await wait();
  }
  if(q('[data-act="operasi"]')){
    cl('operasi', s.op.opsi.filter(function(o){return !o[2];})[0][0]);
    if(q('.opt.no') || q('.fb.no')) F(k+' operasi langsung diberi tahu salah sebelum Periksa');
    cl('periksaOperasi'); if(!q('.fb.no')) F(k+' operasi salah tidak ditolak setelah Periksa');
    cl('operasi', s.op.opsi.filter(function(o){return o[2];})[0][0]); cl('periksaOperasi'); cl('lanjutHitung'); await wait();
  }
  if(benar){
    s.f.forEach(function(f){ cl('focus', f.key); ketik(teks(f.jawab,f.unit)); });
    cl('kpGo'); await wait();
    if(!q('.fb.ok')) F(k+' soal '+(idx+1)+' jawaban benar ditolak: '+((q('.fb')||{}).textContent||''));
  } else {
    for(var t=0; t<2 && q('[data-act="periksa"]'); t++){ s.f.forEach(function(f){ cl('focus', f.key); cl('key','7'); }); cl('kpGo'); await wait(); }
  }
  var iB = s.cek.opsi.map(function(o){return o[1];}).indexOf(1);
  var ic = benar ? iB : (iB===0?1:0); var nFb = qa('.fb').length; cl('pilihCek', ic); if(qa('.fb').length!==nFb || qa('.opt.ok,.opt.no').length) F(k+' cek langsung diberi tahu'); cl('cek', ic); await wait();
  while(q('[data-act="bahasNext"]')) cl('bahasNext');
  cl('soalNext'); await wait();
}
async function modul(k){
  location.hash='belajar'; await wait(80);
  if(q('[data-act="tutupModul"]')){ cl('tutupModul'); await wait(); }
  cl('bukaModul', k); await wait(80);
  var n=0; while(q('[data-act="istNext"]') && n<10){ cl('istNext'); n++; await wait(); }
  n=0; while(q('[data-act="contohNext"]') && n<10){ cl('contohNext'); n++; await wait(); }
  cl('focus','rump'); ketik(RUMP[k]); cl('kpGo'); await wait();
  if(!q('.fb.ok')) F(k+' contoh rumpang ditolak: '+((q('.fb')||{}).textContent||''));
  cl('keLatihan'); await wait();
  for(var i=0;i<4;i++){ await soal(k, i, i%2===0); }
  cl('paas','5'); cl('paasKirim'); await wait();
  var lit = q('[data-act="bukaLit"]');
  L(k+' selesai → '+(q('.card h2')||{}).textContent+(lit?' · tombol literasi: '+lit.textContent:''));
}

/* ---------- 3. Tantangan Literasi ---------- */
async function literasi(T, cobaSalah){
  location.hash='literasi'; await wait(80);
  if(q('[data-act="tutupLit"]')){ cl('tutupLit'); await wait(); }
  cl('bukaLit', T.id); await wait();
  if(cobaSalah){
    var peng = T.info.filter(function(x){return !x[2];})[0][0];
    cl('info', peng); cl('litCek1'); if(!q('.fb.no')) F(T.id+' info pengecoh tidak ditolak'); cl('info', peng);
  }
  T.info.forEach(function(x){ if(x[2]) cl('info', x[0]); });
  cl('litCek1'); if(!q('.fb.ok')) F(T.id+' langkah 1 ditolak'); cl('litLanjut'); await wait();
  T.ubah.forEach(function(u,qi){ cl('ubah', qi+':'+u.opsi.filter(function(o){return o[2];})[0][0]); });
  cl('litCek2'); if(!q('.fb.ok')) F(T.id+' langkah 2 ditolak: '+((q('.fb')||{}).textContent||'')); cl('litLanjut'); await wait();
  if(cobaSalah){ T.hitung.forEach(function(h){ cl('focus',h.key); ketik('7'); }); cl('kpGo'); if(!q('.fb.no')) F(T.id+' hitungan salah tidak ditolak'); }
  T.hitung.forEach(function(h){ cl('focus',h.key); while(window.__S.vals[h.key]) cl('key','del'); ketik(teks(h.jawab,h.unit)); });
  cl('kpGo'); if(!q('.fb.ok')) F(T.id+' langkah 3 ditolak: '+((q('.fb')||{}).textContent||'')); cl('litLanjut'); await wait();
  var P=T.putus;
  if(cobaSalah){ cl('litPilih', P.pilihan.filter(function(p){return p[0]!==P.benar;})[0][0]); cl('alasan', P.alasan.filter(function(a){return !a[2];})[0][0]); cl('litCek4'); if(!q('.fb.no')) F(T.id+' keputusan salah tidak ditolak'); }
  cl('litPilih', P.benar); cl('alasan', P.alasan.filter(function(a){return a[2];})[0][0]); cl('litCek4');
  if(!q('.fb.ok')) F(T.id+' langkah 4 ditolak'); else { cl('litPikir'); L('Literasi '+T.id+' ('+T.modul+') "'+T.judul+'" selesai'); }
}

/* ---------- 4. Pasar Pintar ---------- */
function himpunan(Mi){
  var lain = Mi.barang.filter(function(b){return b.id!==Mi.wajib;}), hasil=[];
  for(var mask=1; mask<(1<<lain.length); mask++){
    var set=[Mi.wajib]; lain.forEach(function(b,i){ if(mask&(1<<i)) set.push(b.id); });
    if(set.length<Mi.min) continue;
    var sub=set.reduce(function(a,id){ var b=Mi.barang.filter(function(x){return x.id===id;})[0]; return a+b.h-Math.round(b.h*b.d/100); },0);
    hasil.push({set:set, sub:sub, ppn:sub*Mi.pajak/100, tot:sub+sub*Mi.pajak/100});
  }
  return hasil;
}
async function isiKasir(Mi, h, kembali){
  h.set.forEach(function(id){ var b=Mi.barang.filter(function(x){return x.id===id;})[0]; cl('focus','f_'+id); ketik(b.h-Math.round(b.h*b.d/100)); });
  if(Mi.pajak){ cl('focus','sub'); ketik(h.sub); cl('focus','ppn'); ketik(h.ppn); }
  cl('focus','total'); ketik(h.tot); cl('focus','kembali'); ketik(kembali); cl('kpGo'); await wait();
}
async function belanja(Mi){
  var semua = himpunan(Mi), lebih = semua.filter(function(x){return x.tot>Mi.anggaran;})[0], cukup = semua.filter(function(x){return x.tot<=Mi.anggaran;});
  var pilih = cukup[cukup.length-1];
  if(!pilih){ F(Mi.id+' tidak ada kombinasi yang cukup'); return; }
  if(lebih){
    lebih.set.forEach(function(id){ cl('barang',id); }); cl('keKasir'); await wait();
    await isiKasir(Mi, lebih, 1);
    if(!q('[data-act="pasarBack"].btn')) F(Mi.id+' uang tidak cukup tidak terdeteksi: '+((q('.fb')||{}).textContent||'')); else L('   '+Mi.id+' kasus uang tidak cukup terdeteksi ('+lebih.set.join('+')+' = Rp'+lebih.tot+')');
    cl('pasarBack'); await wait();
    lebih.set.forEach(function(id){ cl('barang',id); });
  }
  pilih.set.forEach(function(id){ cl('barang',id); }); cl('keKasir'); await wait();
  await isiKasir(Mi, pilih, Mi.anggaran-pilih.tot);
  if(!q('.struk')) F(Mi.id+' struk tidak muncul: '+((q('.fb')||{}).textContent||'')); else L('Misi '+Mi.id+' "'+Mi.judul+'" selesai ('+pilih.set.join('+')+', total Rp'+pilih.tot+')');
}
async function jual(Mi){
  Mi.f.forEach(function(f){ cl('focus',f.key); ketik(teks(f.jawab,f.unit)); }); cl('kpGo'); await wait();
  if(!q('[data-act="jualPutus"]')){ F(Mi.id+' hitungan benar ditolak: '+((q('.fb')||{}).textContent||'')); return; }
  var salah = Mi.putus.opsi.map(function(o){return o[1];}).indexOf(0), benar = Mi.putus.opsi.map(function(o){return o[1];}).indexOf(1);
  cl('jualPutus', salah); if(q('.fb.no')) F(Mi.id+' keputusan langsung diberi tahu'); cl('periksaPutus'); if(!q('.fb.no')) F(Mi.id+' keputusan salah tidak ditolak');
  cl('jualPutus', benar); cl('periksaPutus'); cl('jualSelesai'); await wait();
  if(!q('.struk')) F(Mi.id+' laporan tidak muncul'); else L('Misi '+Mi.id+' "'+Mi.judul+'" selesai');
}
async function pasar(Mi){
  location.hash='pasar'; await wait(80);
  if(q('[data-act="tutupMisi"]')){ cl('tutupMisi'); await wait(); }
  cl('bukaMisi', Mi.id); await wait();
  if(Mi.jenis==='belanja') await belanja(Mi); else await jual(Mi);
}

async function jalan(){
  try{
    if(q('[data-act="lewatiNama"]')){ cl('lewatiNama'); await wait(); }
    ujiGenerator();
    var urut = ['M0','M1','M2','M3','M4','M5','M6','M7'];
    for(var i=0;i<urut.length;i++){ await modul(urut[i]); }
    for(var j=0;j<window.__LIT.length;j++){ await literasi(window.__LIT[j], j===0); }
    for(var k=0;k<window.__MISI.length;k++){ await pasar(window.__MISI[k]); }
    location.hash='beranda'; await wait(80);
    var S0 = window.__S, m0 = S0.musik;
    cl('musikToggle'); if(S0.musik===m0) F('tombol musik di Beranda tidak bekerja'); cl('musikToggle');
    location.hash='rapor'; await wait(80);
    var e0 = S0.efek; cl('efekToggle'); if(S0.efek===e0) F('saklar efek suara tidak bekerja'); cl('efekToggle');
    if(!q('[data-act="musikToggle"]')) F('saklar musik tidak ada di Rapor');
    L('Audio: Web Audio tersedia = '+(!!(window.AudioContext||window.webkitAudioContext))+', musik '+(S0.musik?'nyala':'mati')+', efek '+(S0.efek?'nyala':'mati'));
    var st = window.__S.stats;
    L('Statistik akhir: modul '+Object.keys(st.modul).length+'/8, literasi '+Object.keys(st.litDone).length+'/7, misi '+Object.keys(st.pasarDone).length+'/6, miskonsepsi '+JSON.stringify(st.mk)+', pilihan ganda benar pertama '+st.pg.benar+'/'+st.pg.total+', jawaban diungkap setelah 2x salah: '+ungkap+' kali');
    location.hash='beranda'; await wait(80);
    if(/segera hadir/i.test(document.body.innerText)) F('Masih ada teks "segera hadir"');
  }catch(e){ F('BERHENTI: '+e.message); }
  L('Pengecekan lebar layar: '+cekLayar+' kali di lebar '+window.innerWidth+'px');
  var pre = document.createElement('pre'); pre.id='hasil-uji'; pre.style.display='none';
  pre.textContent = (gagal ? 'HASIL: '+gagal+' MASALAH' : 'HASIL: SEMUA LULUS')+'\n'+log.join('\n');
  document.body.appendChild(pre);
}
window.addEventListener('load', function(){ setTimeout(jalan, 100); });
})();
