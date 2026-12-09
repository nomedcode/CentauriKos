# Activity diagram

Notasi UML 2.5 dengan swimlane horizontal: satu lajur per aktor, alur dari kiri ke kanan. Lingkaran penuh adalah awal, lingkaran bercincin adalah akhir, belah ketupat adalah decision atau merge dengan guard dalam `[...]`. Warna lajur sama dengan warna aktor di [diagram use case](use-cases.md).

Untuk membuat ulang: `python3 docs/diagrams/generate_activity_diagrams.py`. Script ini gagal kalau ada alur yang menembus node atau saling bersilangan, lalu mencetak perintah Chrome untuk membuat PNG tiap diagram.

## Registrasi & login

![Activity diagram registrasi dan login](diagrams/activity-auth.svg)

- Pendaftaran (`auth/register`) hanya menerima peran `seeker` atau `owner`; admin dibuat lewat `npm run seed`. Email dicek formatnya dan harus belum terdaftar, kata sandi minimal 8 karakter.
- Login (`auth/login`) memberi pesan yang sama untuk email tidak dikenal dan kata sandi salah. Akun yang dinonaktifkan admin ditolak.
- Token JWT disimpan di `localStorage` dan dihapus otomatis saat API membalas 401.

## Sewa & bayar QRIS

![Activity diagram sewa dan bayar QRIS](diagrams/activity-booking.svg)

- `bookings/create` mengecek tanggal mulai (paling lambat 90 hari ke depan), unit yang tersedia, dan booking `pending`/`awaiting_payment` lain di kos yang sama.
- `bookings/approve` mengecek ulang unit dengan row lock dan memberi batas bayar `payment_window_hours` (default 24 jam).
- Pembayaran lunas lewat `payments/reconcile` atau notifikasi `payments/doku-notify`. Booking yang lewat batas bayar menjadi `expired` setelah status DOKU dicek ulang. Detail: [domain.md](domain.md#booking-lifecycle).

## Kelola kos (pemilik)

![Activity diagram kelola kos](diagrams/activity-kos.svg)

- Wizard kos baru: Nama & tipe, Lokasi, Fasilitas, Deskripsi. Wilayah harus lengkap sampai kelurahan/desa; nama wilayah diisi server dari `regionCode`.
- Foto: `uploads/presign` (maksimal 15 foto, JPG/PNG/WEBP hingga 5 MB), unggah langsung ke S3, lalu `owner/photos/upload` mengecek isi file. Foto pertama menjadi sampul.
- Kos tampil di pencarian kalau statusnya `active`, pemiliknya aktif, dan punya minimal satu tipe kamar.

## Penarikan saldo

![Activity diagram penarikan saldo](diagrams/activity-withdrawal.svg)

- Saldo = subtotal sewa `paid` − penarikan `paid` − penarikan `requested`.
- `owner/withdrawals/request` butuh data rekening lengkap, jumlah ≥ `min_withdrawal` (default Rp50.000) dan ≤ saldo.
- Admin (`admin/withdrawals/process`) menandai `paid` dengan nomor referensi transfer, atau `rejected` dengan alasan; penarikan yang ditolak otomatis kembali ke saldo.
