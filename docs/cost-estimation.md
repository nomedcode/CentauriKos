# Estimasi biaya

Harga **on-demand region Jakarta (`ap-southeast-3`)**, diambil dari AWS Pricing API pada 2026-12-07. Harga bisa berubah; cek ulang sebelum dipakai sebagai acuan. Estimasi ini **bukan jaminan**, dan AWS Budgets hanya mengirim peringatan, bukan membatasi pengeluaran.

## Harga satuan yang dipakai

| Komponen | Harga |
| --- | --- |
| Aurora Serverless v2 (Aurora Standard) | $0,20 per ACU-jam (Singapore sama) |
| Aurora storage | $0,11 per GB-bulan |
| Aurora I/O | $0,22 per 1 juta request |
| Backup/snapshot Aurora di luar alokasi gratis | $0,023 per GB-bulan |
| Lambda arm64 | $0,0000133334 per GB-detik (setelah free tier) |
| API Gateway HTTP API | $1,29 per 1 juta request (tier pertama) |
| S3 Standard | $0,025 per GB-bulan |

Free tier yang relevan (berlaku selalu, tidak hanya 12 bulan): Lambda 1 juta request + 400.000 GB-detik/bulan; CloudFront 1 TB transfer + 10 juta request/bulan; CloudFront Functions 2 juta invocation; CloudWatch 10 alarm + 3 dashboard; SSM Parameter Store Standard gratis.

## Skenario: trafik rendah, auto-pause berhasil

Asumsi: ~30 sesi pemakaian per bulan, masing-masing ~30 menit aktif + 5 menit sebelum pause, rata-rata ~0,75 ACU saat aktif.

| Komponen | Hitungan | Per bulan |
| --- | --- | --- |
| Aurora compute | 30 × 35 menit ≈ 17,5 jam × 0,75 ACU × $0,20 | ≈ $2,60 |
| Aurora storage + I/O | < 1 GB × $0,11 + < 1 juta I/O | ≈ $0,15 |
| Backup otomatis (retensi 1 hari) | Dalam alokasi gratis | $0 |
| Lambda | Jauh di bawah free tier | $0 |
| API Gateway | < 50 ribu request | < $0,10 |
| CloudFront | Di bawah free tier | $0 |
| S3 (frontend, media, state, backup) | < 1 GB | < $0,10 |
| CloudWatch (log 7 hari, 4 alarm, 1 dashboard) | Volume log kecil | < $0,50 |
| VPC | Tanpa NAT, gateway endpoint gratis, tanpa IPv4 publik | $0 |
| **Total** | | **≈ $2–4** |

Ini sejalan dengan estimasi perencanaan $3–7 per bulan. Kredit promosi AWS (jika ada) mengurangi tagihan.

## Risiko biaya

| Kejadian | Dampak |
| --- | --- |
| **Auto-pause gagal** (koneksi terbuka, polling, monitor eksternal) | Aurora jalan terus ≥ 0,5 ACU: 730 jam × 0,5 × $0,20 ≈ **$73/bulan**. Alarm `centaurikos-aurora-not-pausing` berbunyi setelah 6 jam. |
| Trafik tinggi | Aurora naik sampai 2 ACU ($0,40/jam); Lambda dan API Gateway tetap murah. |
| Snapshot dan media backup setelah destroy | Snapshot ditagih per GB-bulan ($0,023) selama disimpan; media backup per GB S3. Hapus yang tidak dipakai. |
| Bucket state Terraform | Beberapa KB dengan versioning; praktis $0. |
| Infrastruktur tidak di-destroy setelah evaluasi | Aurora storage, log, dan S3 tetap ditagih (kecil); compute nol selama pause. Jalankan Destroy setelah selesai. |
| Destroy (tanpa backup) | Tidak ada biaya compute atau storage aplikasi tersisa; hanya resource bootstrap (≈ $0). |

## Alasan desain hemat biaya

- Tidak ada NAT Gateway (≈ $30+/bulan), RDS Proxy, reader Aurora, provisioned concurrency, interface endpoint, WAF, atau custom domain.
- Aurora min 0 ACU dengan auto-pause 300 detik; pool koneksi ditutup setelah setiap invocation agar database bisa pause.
- Satu Lambda untuk semua route; log retensi 7 hari; alarm sedikit.
