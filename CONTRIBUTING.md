# Panduan Kontribusi

Semua pengembangan berjalan **lokal dengan Docker Compose**. Kamu tidak butuh akun AWS, credential AWS, Terraform, atau akses ke database production.

## 1. Setup lokal

```bash
git clone https://github.com/nomedcode/CentauriKos.git && cd CentauriKos
cp .env.example .env          # default-nya sudah cukup untuk development
docker compose up -d --build
```

- Web: http://localhost:5173 · API: http://localhost:8080/api/... · MySQL: 127.0.0.1:3307
- Akun demo: `pencari@kost.local` / `pemilik@kost.local`, password `password123`. Admin: `ADMIN_EMAIL` / `ADMIN_PASSWORD` di `.env`.
- Saat start, backend menjalankan `npm run migrate` → `npm run seed` → `npm run dev`. Data demo (12 kos + foto placeholder) dibuat otomatis di database kosong.
- Reset total (hapus data lokal): `docker compose down -v && docker compose up -d`.

`.env` hanya untuk lokal. Secret deployment ada di AWS SSM Parameter Store dan tidak pernah dibutuhkan kontributor.

## 2. Alur kerja

1. `git switch main && git pull`
2. Buat branch: `feat/<nama-singkat>`, `fix/<nama-singkat>`, `docs/...`, `chore/...`
3. Kembangkan dan tes secara lokal.
4. Jalankan pengecekan (bagian 3).
5. Buka Pull Request ke `main`. CI berjalan otomatis (tanpa AWS).
6. Maintainer me-review. Perubahan di path sensitif (lihat `.github/CODEOWNERS`) wajib di-review code owner.
7. Setelah merge, **maintainer** yang menjalankan deploy secara manual. Push ke `main` tidak pernah men-deploy apa pun.

Commit: pesan singkat dan jelas, satu perubahan per commit.

## 3. Pengecekan sebelum PR

```bash
cd backend && npm run typecheck && npm test && npm run build
cd frontend && npm run build
```

Kalau menyentuh database (migration, repository, seed), jalankan juga integration test dengan MySQL Docker yang sedang jalan:

```bash
cd backend && npm run test:integration     # pakai root MySQL compose (127.0.0.1:3307)
```

CI menjalankan semua ini plus integration test di MySQL 8.0 (setara Aurora MySQL 3) dan 8.4, `terraform validate`, dan ShellCheck.

## 4. Database migration

Skema awal (`backend/database/regions.sql` + `schema.sql`) **dibekukan sebagai baseline**. Setiap perubahan skema baru adalah file migration:

```text
backend/database/migrations/0001_add_room_floor.sql
backend/database/migrations/0002_index_bookings_created_at.sql
```

Aturan:

- Nama: `NNNN_deskripsi_snake_case.sql`, nomor 4 digit, urut. Ambil nomor berikutnya setelah rebase ke `main`; jika bentrok, nomori ulang file milikmu.
- **Jangan pernah mengubah migration yang sudah di-merge.** Runner menyimpan checksum dan akan menolak jalan. Buat migration baru untuk koreksi.
- Forward-only, tidak ada "down". Usahakan backward-compatible (tambah kolom `NULL`/dengan default dulu, hapus kolom lama di migration terpisah setelah kode tidak memakainya), karena kode lama dan baru bisa sempat berjalan bersamaan.
- DDL MySQL tidak transactional: satu migration sebaiknya berisi satu perubahan kecil.
- Jangan menulis `SET time_zone`, `USE`, atau nama database di migration.
- Setelah menambah kolom, update `…Row`, mapper `to…()`, dan type di repository terkait (lihat `docs/backend.md`).

Mencoba migration lokal:

```bash
docker compose restart backend          # migrate jalan saat start
# atau langsung:
cd backend && DB_HOST=127.0.0.1 DB_PORT=3307 npm run migrate
```

Untuk menguji dari database kosong: `docker compose down -v && docker compose up -d`.

## 5. Konvensi backend

- Satu folder per domain di `backend/src/modules/`: routes → controller → service → repository. SQL mentah dengan placeholder `?` hanya di repository.
- Endpoint baru cukup didaftarkan di `backend/src/routes.ts`. API Gateway memakai route catch-all, jadi **tidak perlu perubahan infrastruktur**.
- Halaman frontend baru cukup ditambah di `frontend/src/App.jsx`. CloudFront Function mengarahkan semua route tanpa ekstensi ke `index.html`.
- Detail lengkap: [docs/backend.md](docs/backend.md), [docs/frontend.md](docs/frontend.md), [docs/conventions.md](docs/conventions.md).

## 6. Storage

Selalu pakai abstraksi di `backend/src/storage/` (`getStorage()`, `createImageUploadTarget()`, `claimUploadedImage()`). Lokal memakai disk (`STORAGE_DRIVER=local`), production memakai S3 presigned POST. Jangan memanggil AWS SDK langsung dari module domain.

## 7. Kompatibilitas Lambda

Backend production berjalan di AWS Lambda:

- **Stateless.** Jangan menyimpan state di memori antar-request atau menulis file lokal (kecuali `/tmp` sementara).
- **Tanpa background job.** Semua pekerjaan harus selesai sebelum response dikirim. Pool koneksi database ditutup setelah setiap invocation.
- **Batas waktu 29 detik** per request (API Gateway 30 detik). Request pertama setelah database idle bisa butuh ~15 detik (Aurora resume).
- **Jangan ada polling/cron yang menyentuh database**: itu mencegah Aurora auto-pause dan menaikkan biaya.
- Dependency baru harus bisa di-bundle esbuild (pure JS; hindari native module).

## 8. Batasan jaringan (API eksternal)

Lambda production berada di subnet privat **tanpa akses internet** (tanpa NAT Gateway, demi biaya). Lambda hanya bisa menjangkau Aurora dan S3. Artinya:

- Panggilan ke API pihak ketiga (DOKU, email, peta, dll.) **tidak akan berhasil** di production, walaupun berjalan lokal.
- Pembayaran di deployment memakai **mode demo** (simulasi, tanpa uang sungguhan).
- Fitur yang butuh internet keluar wajib dibahas dulu dengan maintainer (perlu review infrastruktur dan biaya).

## 9. Batas kepemilikan

| Area | Siapa yang mengubah | Review |
| --- | --- | --- |
| `frontend/`, `backend/src/modules/`, `backend/src/helpers/` | Semua kontributor | 1 reviewer |
| `backend/database/`, `backend/src/{db,config,storage}/`, `backend/src/lambda.ts`, `backend/src/init-lambda.ts`, `backend/build.ts` | Semua kontributor | Code owner |
| `infra/`, `scripts/deployment/`, `.github/` | Maintainer | Code owner |
| Deploy / destroy AWS | Maintainer saja (GitHub environment `aws-demo`) | Approval environment |

## 10. Troubleshooting

| Gejala | Solusi |
| --- | --- |
| Backend container keluar dengan `Migration ... has changed since it was applied` | File migration yang sudah jalan diubah. Kembalikan isi aslinya (`git checkout main -- backend/database/migrations/<file>`), lalu buat migration baru. |
| `Migration NNNN_x failed: ...` | Perbaiki SQL. Jika sebagian statement sudah jalan, lihat "Recovering from a failed migration" di [docs/setup.md](docs/setup.md#recovering-from-a-failed-migration). |
| `Incomplete baseline` | Inisialisasi awal terputus. Di lokal: `docker compose down -v && docker compose up -d`. |
| Port 3307/5173/8080 sudah dipakai | Hentikan proses lain atau ubah mapping port di `docker-compose.yml` secara lokal (jangan di-commit). |
| `JWT_SECRET must be at least 32 characters` | Isi `JWT_SECRET` di `.env` (`openssl rand -hex 32`). |
| Upload foto gagal lokal | Pastikan `STORAGE_DRIVER=local` dan volume `uploads` ada (`docker compose up -d`). |
