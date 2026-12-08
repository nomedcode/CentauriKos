# CentauriKos
![Beranda Centauri Kos](docs/screenshots/home.png)

Marketplace kos: Pemilik Kos, Pencari Kos, Admin Web. Backend TypeScript (Node 26 + Hono, deploy ke AWS Lambda) + MySQL 8.4 / Aurora + React/Vite (MUI).

Dokumentasi developer: [docs/](docs/README.md)

## Use case

![Diagram use case CentauriKos](docs/diagrams/use-case.svg)

Daftar aktor, use case UC-01–UC-27, dan relasinya: [docs/use-cases.md](docs/use-cases.md).

## Menjalankan

```bash
cp .env.example .env    # isi JWT_SECRET (openssl rand -hex 32)
docker compose up -d --build
```

- Web: http://localhost:5173
- API langsung: http://localhost:8080/api/...
- MySQL: 127.0.0.1:3307

Akun awal (dibuat otomatis):
- Admin: `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env` (default `admin@kost.local` / `admin12345`)
- Jika `DEMO_MODE=1`: pemilik `pemilik@kost.local` … `pemilik6@kost.local`, pencari `pencari@kost.local` … `pencari16@kost.local`, password `password123`

Data demo (kos dengan foto, booking, dan ulasan) dibuat saat database masih kosong: dari `backend/database/demo/` jika ada (folder privat, tidak masuk git), atau dari fixture `backend/database/fixtures/demo-catalog.json` (12 kos, foto placeholder). Untuk membuat ulang: `docker compose down -v && docker compose up -d`.

Perubahan skema database ditulis sebagai migration di `backend/database/migrations/` dan dijalankan otomatis saat backend start.

## Pembayaran QRIS (DOKU)

Isi variabel `DOKU_*` di `.env`. Selama belum diisi dan `DEMO_MODE=1`, QR yang tampil adalah QR demo dan tombol **Bayar (Demo)** muncul di dialog pembayaran.

Alur: pencari mengajukan sewa → pemilik menyetujui → pencari membayar total (sewa + platform fee) via QRIS dalam batas waktu → saldo pemilik bertambah sebesar biaya sewa → pemilik mengajukan penarikan → admin transfer manual dan menandai selesai.

Status pembayaran dicek lewat polling (`payments/reconcile`) dan notifikasi DOKU ke `/api/payments/doku-notify` (atur `DOKU_NOTIFICATION_URL` ke URL publik).

## Struktur

- `backend/src/modules/` — satu folder per domain (routes → controller → service → repository)
- `backend/src/helpers/`, `backend/src/db/` — helper bersama (validasi, tanggal, query, transaksi)
- `backend/database/schema.sql` — skema + data awal (dijalankan saat volume MySQL pertama kali dibuat)
- `frontend/src/` — React app

## Deploy ke AWS

Serverless (CloudFront + S3 + API Gateway + Lambda + Aurora Serverless v2), Terraform, dan GitHub Actions dengan OIDC. Deploy dan destroy dijalankan manual oleh maintainer; kontributor tidak butuh akses AWS. Pembayaran di deployment memakai **mode demo** (simulasi).

- Arsitektur dan cara kerja: [docs/deployment.md](docs/deployment.md)
- Runbook (bootstrap, deploy, destroy, restore): [docs/operations.md](docs/operations.md)
- Estimasi biaya: [docs/cost-estimation.md](docs/cost-estimation.md)
