# CentauriKos
![Beranda Centauri Kos](docs/screenshots/home.png)

Marketplace kos: Pemilik Kos, Pencari Kos, Admin Web. PHP 8.5 (tanpa framework, PDO) + MySQL 8.4 + React/Vite (MUI).

Dokumentasi developer: [docs/](docs/README.md)

## Menjalankan

```bash
cp .env.example .env
docker compose up -d --build
```

- Web: http://localhost:5173
- API langsung: http://localhost:8080/api/...
- MySQL: 127.0.0.1:3307

Akun awal (dibuat otomatis):
- Admin: `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env` (default `admin@kost.local` / `admin12345`)
- Jika `DEMO_MODE=1`: pemilik `pemilik@kost.local` … `pemilik6@kost.local`, pencari `pencari@kost.local` … `pencari16@kost.local`, password `password123`

Data demo (40 kos dengan foto, booking, dan ulasan) dibuat saat database masih kosong dari `backend/database/demo/` (`kos.json` + folder `photos/`). Folder ini tidak masuk git; tanpa folder ini, hanya akun demo yang dibuat. Untuk membuat ulang: `docker compose down -v && docker compose up -d`.

## Pembayaran QRIS (DOKU)

Isi variabel `DOKU_*` di `.env`. Selama belum diisi dan `DEMO_MODE=1`, QR yang tampil adalah QR demo dan tombol **Bayar (Demo)** muncul di dialog pembayaran.

Alur: pencari mengajukan sewa → pemilik menyetujui → pencari membayar total (sewa + platform fee) via QRIS dalam batas waktu → saldo pemilik bertambah sebesar biaya sewa → pemilik mengajukan penarikan → admin transfer manual dan menandai selesai.

Status pembayaran dicek lewat polling (`payments/reconcile.php`) dan notifikasi DOKU ke `/api/payments/doku-notify.php` (atur `DOKU_NOTIFICATION_URL` ke URL publik).

## Struktur

- `backend/public/api/**.php` — satu file per endpoint
- `backend/src/` — helper (db, auth/session, booking, doku, payment)
- `backend/database/schema.sql` — skema + data awal (dijalankan saat volume MySQL pertama kali dibuat)
- `frontend/src/` — React app
