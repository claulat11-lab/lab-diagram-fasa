# Lab diagram fasa

Aplikasi web interaktif untuk belajar diagram fasa logam. Bisa dibuka di HP, iPad, dan laptop.

## Isi

- **Diagram umum:** Fe–Fe₃C, Fe–Zn, Cu–Ni, Pb–Sn, Cu–Ag, Cu–Zn, Al–Si, Al–Cu, lengkap dengan garis A1, A2, A3, Acm, liquidus, solidus, dan solvus
- **Diagram buatan sendiri:** biner, terner, dan kuaterner dari 28 unsur
- **Mikrostruktur:** berlabel, bisa dilihat dan di-pin langsung di diagram, dengan animasi pendinginan
- **Sifat:** kekerasan, kekuatan, keuletan, dan ketangguhan (skala perbandingan)
- **Hitungan:** lever rule, fraksi volume, mikrokonstituen, aturan fasa Gibbs, difusi Fick I dan II
- **Perlakuan panas baja:** TTT, CCT, dan tempering
- **Struktur kristal, glosarium, dan referensi**

## Menjalankan

Tidak perlu proses build. Buka `index.html`, atau jalankan server lokal:

```bash
python3 -m http.server 8000
```

Untuk GitHub Pages: Settings, Pages, Deploy from a branch, `main`, folder `/ (root)`.

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Halaman dan gaya |
| `app.js` | Diagram, panel hasil, mikrostruktur, sifat, tampilan perlakuan panas |
| `engine.js` | Data unsur, model termodinamika, kesetimbangan 2 sampai 4 komponen, difusi |
| `heat.js` | Kinetika TTT/CCT, kekerasan, tempering |
| `mur.js` | Maskot Si Mur dan animasinya |
| `glossary.js`, `refs.js` | Isi glosarium dan referensi |

## Catatan

Disusun dengan mengacu pada sumber di tab Referensi dan dengan bantuan AI. Sebagian angka dan gambar adalah pendekatan. Cocokkan dengan sumber aslinya sebelum dipakai untuk tugas, tesis, paper, atau pekerjaan.

## Kredit

© 2026 CLTH, [github.com/claulat11-lab](https://github.com/claulat11-lab)
