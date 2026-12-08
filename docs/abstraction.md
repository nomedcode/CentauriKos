# Abstraksi

**Latar belakang:** Pencari kos umumnya mengandalkan informasi yang tersebar di media sosial, grup percakapan, dan survei langsung. Akibatnya, harga, fasilitas, dan ketersediaan kamar antarkos sulit dibandingkan, sementara pemilik kos mencatat pengajuan sewa dan pembayaran secara terpisah.

**Tujuan:** Proyek ini bertujuan merancang dan membangun CentauriKos, aplikasi web *marketplace* kos bulanan yang mempertemukan pencari kos dan pemilik kos dalam satu platform. Admin akan bertugas memoderasi isi platform dan menyalurkan dana sewa kepada pemilik.

**Rencana fitur:** Aplikasi dirancang untuk empat jenis pengguna, yaitu pengunjung, pencari kos, pemilik kos, dan admin, dengan total 27 *use case*.

Pengunjung dapat mencari kos berdasarkan nama, alamat, atau wilayah, lalu mem-*filter* hasilnya menurut kota, tipe kos (putra, putri, campur), rentang harga, dan fasilitas. Halaman detail akan menampilkan foto, fasilitas, tipe kamar beserta jumlah unit tersedia, dan ulasan penghuni.

Pencari kos dapat menyimpan kos favorit dan mengajukan sewa dengan memilih tipe kamar, tanggal mulai, serta durasi satu sampai dua belas bulan. Total biaya terdiri atas harga sewa dan biaya layanan platform yang ditanggung pencari. Pembayaran dilakukan dengan QRIS setelah pemilik menyetujui pengajuan dan harus selesai dalam batas waktu tertentu. Pengajuan yang tidak dibayar akan *expired* secara otomatis. Pencari dapat membatalkan sewa sebelum membayar dan memberi ulasan berbintang satu sampai lima setelah pembayaran lunas.

Pemilik kos dapat mengelola data kos dengan alamat berbasis wilayah administratif Indonesia, meng-*upload* foto, serta mengatur harga dan jumlah unit tiap tipe kamar. *Dashboard* pemilik direncanakan menampilkan jumlah kos, tingkat keterisian kamar, pengajuan baru, dan saldo hasil sewa yang dapat ditarik ke rekening bank.

Admin dapat memantau statistik transaksi, menonaktifkan akun, menangguhkan kos, mengelola daftar fasilitas, dan memproses penarikan dana pemilik. Besar biaya layanan, batas waktu pembayaran, dan minimal penarikan dapat diatur oleh admin.

**Teknologi:** *Backend* akan ditulis dalam TypeScript dengan Node.js dan *framework* Hono, sedangkan *frontend* dan UI dibangun dengan React, Vite, dan Material UI. *Database* menggunakan MySQL, dan pembayaran QRIS terhubung dengan *payment gateway* DOKU. Aplikasi direncanakan berjalan di AWS menggunakan Lambda, API Gateway, CloudFront, S3, dan Aurora Serverless, dengan *infrastructure as code* melalui Terraform.

**Hasil yang diharapkan:** Alur sewa dari pencarian, pengajuan, persetujuan, hingga pembayaran diharapkan tercatat dalam satu sistem. Jumlah kamar tersedia akan dihitung otomatis dari sewa yang aktif, sehingga satu unit tidak dapat disetujui untuk dua penyewa pada waktu yang sama.
