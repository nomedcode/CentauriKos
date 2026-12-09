# Use case

![Diagram use case CentauriKos](diagrams/use-case.svg)

Notasi UML 2.5. Warna oval menandai kelompok use case (Jelajahi kos, Akun, Sewa & pembayaran, Kelola kos, Sewa & keuangan pemilik, Administrasi). Nomor UC ada di tabel di bawah. Untuk membuat ulang diagram: `python3 docs/diagrams/generate_use_case_diagram.py`, lalu buat PNG-nya dengan Chrome (bukan `rsvg-convert`, yang mengabaikan font Amazon Ember yang di-embed):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1600,1560 --screenshot=docs/diagrams/use-case.png "file://$PWD/docs/diagrams/use-case.svg"
```

Alur langkah demi langkah untuk use case utama ada di [activity-diagrams.md](activity-diagrams.md).

## Aktor

| Aktor | Jenis | Keterangan |
| --- | --- | --- |
| Pengunjung | Primer | Pengguna yang belum login. Dapat menjelajahi kos dan mendaftar akun. |
| Pencari Kos | Primer | Pengguna dengan peran `seeker`. Turunan (generalisasi) dari Pengunjung, jadi mewarisi semua use case Pengunjung. |
| Pemilik Kos | Primer | Pengguna dengan peran `owner`. Mengelola kos dan menerima pembayaran sewa. |
| Admin | Primer | Pengguna dengan peran `admin`. Dibuat lewat `npm run seed`, tidak bisa mendaftar sendiri. |
| DOKU | Sekunder (sistem eksternal) | Payment gateway QRIS. Mengonfirmasi pembayaran lewat notifikasi (`payments/doku-notify`) dan pengecekan status. |

## Daftar use case

| ID | Use case | Aktor | Deskripsi | Endpoint |
| --- | --- | --- | --- | --- |
| UC-01 | Cari kos | Pengunjung | Mencari kos berdasarkan nama, alamat, atau wilayah. | `GET properties/search`, `properties/cities` |
| UC-02 | Filter kos | (extend UC-01) | Menyaring hasil pencarian berdasarkan kota, tipe kos, harga, dan fasilitas. | `GET properties/search` |
| UC-03 | Lihat detail kos | Pengunjung | Melihat foto, fasilitas, tipe kamar, ketersediaan, dan ulasan kos. | `GET properties/detail`, `reviews/list` |
| UC-04 | Daftar akun | Pengunjung | Mendaftar sebagai pencari atau pemilik kos. | `POST auth/register` |
| UC-05 | Langganan newsletter | Pengunjung | Mendaftarkan email untuk newsletter. | `POST newsletter/subscribe` |
| UC-06 | Login | Pencari Kos, Pemilik Kos, Admin | Masuk dengan email dan password. Syarat semua use case UC-07 sampai UC-27. | `POST auth/login` |
| UC-07 | Kelola profil | Pencari Kos, Pemilik Kos, Admin | Mengubah data diri dan foto profil. | `POST auth/profile`, `auth/avatar` |
| UC-08 | Simpan kos favorit | Pencari Kos | Menambah atau menghapus kos dari daftar favorit. | `POST favorites/toggle`, `GET favorites/list` |
| UC-09 | Ajukan sewa | Pencari Kos | Memilih tipe kamar, tanggal mulai, dan durasi (1–12 bulan), lalu mengajukan sewa ke pemilik. | `GET bookings/quote`, `POST bookings/create` |
| UC-10 | Lihat riwayat sewa | Pencari Kos | Melihat daftar dan detail pengajuan sewa beserta statusnya. | `GET bookings/list`, `bookings/detail` |
| UC-11 | Batalkan sewa | (extend UC-10) | Membatalkan sewa yang belum dibayar. Kondisi: status `pending` atau `awaiting_payment`. | `POST bookings/cancel` |
| UC-12 | Bayar sewa via QRIS | DOKU (extend UC-10) | Membayar total sewa + biaya layanan dengan QRIS sebelum batas waktu. Kondisi: status `awaiting_payment`. | `POST payments/create`, `payments/reconcile`, `payments/doku-notify` |
| UC-13 | Beri ulasan | (extend UC-10) | Memberi rating 1–5 dan komentar. Kondisi: status `paid`, belum pernah diulas. | `POST reviews/create` |
| UC-14 | Kelola data kos | Pemilik Kos | Menambah, mengubah, menyembunyikan, dan menghapus kos, termasuk lokasi dan fasilitas. | `owner/properties/*` |
| UC-15 | Kelola foto kos | Pemilik Kos | Mengunggah, menghapus, dan mengurutkan foto kos. | `owner/photos/*`, `uploads/presign` |
| UC-16 | Kelola tipe kamar | Pemilik Kos | Menambah, mengubah, dan menghapus tipe kamar (harga, jumlah unit, ukuran). | `owner/rooms/*` |
| UC-17 | Kelola pengajuan sewa | Pemilik Kos | Menyetujui atau menolak pengajuan sewa yang masuk. | `GET bookings/list`, `POST bookings/approve`, `bookings/reject` |
| UC-18 | Lihat dashboard & saldo | Pemilik Kos | Melihat jumlah kos, keterisian kamar, pengajuan sewa baru, dan saldo yang dapat ditarik. | `GET owner/stats`, `owner/withdrawals/balance` |
| UC-19 | Kelola rekening bank | Pemilik Kos | Mengisi rekening tujuan penarikan dana. | `POST owner/bank` |
| UC-20 | Ajukan penarikan dana | Pemilik Kos | Mengajukan penarikan saldo (minimal sesuai pengaturan) dan melihat riwayatnya. | `owner/withdrawals/*` |
| UC-21 | Lihat dashboard admin | Admin | Melihat statistik pengguna, kos, transaksi, dan pendapatan platform. | `GET admin/stats` |
| UC-22 | Kelola pengguna | Admin | Melihat pengguna dan mengaktifkan atau menonaktifkan akun. | `admin/users/*` |
| UC-23 | Moderasi kos | Admin | Menangguhkan (suspend) atau mengaktifkan kembali kos. | `admin/properties/*` |
| UC-24 | Pantau transaksi | Admin | Melihat semua sewa dan pembayaran. | `GET bookings/list` |
| UC-25 | Proses penarikan dana | Admin | Mentransfer dana secara manual, lalu menandai penarikan selesai atau ditolak. | `admin/withdrawals/*` |
| UC-26 | Kelola fasilitas | Admin | Menambah, mengubah, dan menghapus daftar fasilitas kos. | `admin/facilities/*` |
| UC-27 | Kelola pengaturan | Admin | Mengubah biaya layanan (platform fee), batas waktu bayar, dan minimal penarikan. | `POST admin/settings/save` |

## Relasi

- **Generalisasi:** Pencari Kos → Pengunjung. Pencari Kos dapat melakukan UC-01 sampai UC-05.
- **«extend»:** use case tambahan yang hanya terjadi pada kondisi tertentu, dan panahnya menunjuk ke use case dasar.
  - UC-02 Filter kos → UC-01 Cari kos.
  - UC-11 Batalkan sewa, UC-12 Bayar sewa via QRIS, dan UC-13 Beri ulasan → UC-10 Lihat riwayat sewa. Ketiganya adalah aksi di halaman detail sewa, dan muncul sesuai status sewa.
