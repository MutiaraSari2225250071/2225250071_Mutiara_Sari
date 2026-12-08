# 🛒 Math Market

Aplikasi belajar **Aritmetika Sosial** untuk siswa SMP kelas VII. Siswa belajar untung, rugi, diskon, pajak, dan bunga sambil berbelanja dan berjualan.

**▶ Coba aplikasinya: https://2225250071mutiarasari-pasar-pintar.vercel.app/**

![Tampilan Math Market: layar pembuka, beranda, daftar modul, dan misi belanja](pasar-pintar/docs/gambar/tampilan.png)

| | |
|---|---|
| **Nama** | Mutiara Sari |
| **NIM** | 2225250071 |
| **Program studi** | S1 Pendidikan Matematika |
| **Mata kuliah** | Algoritma dan Pemrograman |
| **Dosen pembimbing** | Dr. Aan Hendrayana, S.Si., M.Pd. |

## Tentang aplikasi

Math Market dirancang dengan **Teori Beban Kognitif** (*Cognitive Load Theory*) agar soal cerita lebih mudah dipahami, dan bertujuan menumbuhkan **literasi matematika** siswa. Kebutuhan fiturnya disusun dari hasil wawancara siswa.

## Fitur

- **8 modul belajar (M0–M7):** persen dan pecahan, untung dan rugi, persentase untung dan rugi, harga dari persentase, diskon, PPN, bruto-neto-tara, serta bunga tunggal.
- **7 Tantangan Literasi:** membaca brosur, struk, dan catatan jualan, lalu mengambil keputusan.
- **6 Misi Pasar:** simulasi belanja dengan uang terbatas dan simulasi berjualan.
- **Tanya Lala:** asisten AI yang memberi petunjuk bertahap dan diatur agar tidak memberi jawaban akhir soal. Tidak tersedia saat Tantangan Literasi dan Misi Pasar.
- **Rapor Saya:** hasil belajar dan jenis kesalahan yang sering muncul.

Setelah pertama kali dibuka, aplikasi bisa dipakai tanpa internet, kecuali Tanya Lala.

## Cara memasang di HP

- **Android:** buka link di Chrome, ketuk menu ⋮, lalu pilih **Instal aplikasi** atau **Tambahkan ke layar utama**.
- **iPhone:** buka link di Safari, ketuk **Bagikan**, lalu pilih **Tambahkan ke Layar Utama**.

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Aplikasi | HTML, CSS, dan JavaScript tanpa *framework*, dalam bentuk PWA |
| Asisten AI | Google Gemini lewat Vercel Serverless Function |
| Hosting | Vercel dan GitHub Pages |

## Privasi

Nama panggilan dan progres siswa hanya tersimpan di perangkat. Pertanyaan ke Lala dikirim ke layanan AI tanpa nama siswa yang tersimpan di aplikasi.

## Isi repositori

| Lokasi | Isi |
|---|---|
| [pasar-pintar/prototipe/pasar-pintar.html](pasar-pintar/prototipe/pasar-pintar.html) | Kode utama aplikasi |
| [pasar-pintar/prototipe/web/](pasar-pintar/prototipe/web/) | Versi web yang di-hosting |
| [pasar-pintar/PRD.md](pasar-pintar/PRD.md) | Rencana produk: masalah, tujuan, dan fitur |
| [pasar-pintar/README.md](pasar-pintar/README.md) | Daftar lengkap dokumen perencanaan |

Folder masih bernama `pasar-pintar`, yaitu nama lama aplikasi ini.
