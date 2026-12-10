# Operasional AWS (maintainer)

Siklus hidup infrastruktur: **Bootstrap → Deploy → Pakai → Destroy → Redeploy**. Bootstrap sekali saja; infrastruktur aplikasi boleh dibuat dan dihapus berkali-kali. Arsitektur: [architecture.md](architecture.md) · biaya: [cost-estimation.md](cost-estimation.md) · cara kerja deploy: [deployment.md](deployment.md).

## 1. Bootstrap (sekali)

Prasyarat di mesin maintainer: AWS CLI v2, Terraform ≥ 1.11, Node 26, `zip`, `curl`, dan identity AWS **administrator** di akun target (`aws sts get-caller-identity`).

1. Pastikan region Jakarta aktif di akun (Account → AWS Regions → `ap-southeast-3`). Jika tidak bisa, pakai `AWS_REGION=ap-southeast-1` (Singapore): harga Aurora Serverless v2 sama ($0,20/ACU-jam), latensi ke Indonesia sedikit lebih tinggi.
2. Jalankan:

   ```bash
   ALERT_EMAIL=email-kamu@example.com AWS_REGION=ap-southeast-3 scripts/deployment/bootstrap.sh
   ```

   Run pertama memakai state lokal, lalu memindahkannya ke bucket `centaurikos-tfstate-<account-id><suffix>` (key `bootstrap/terraform.tfstate`) dan menghapus salinan lokal. Run berikutnya langsung memakai state di S3. OIDC provider GitHub yang sudah ada di akun dipakai ulang, tidak diimpor.
3. Konfirmasi email langganan SNS (alarm) yang dikirim ke `ALERT_EMAIL`.
4. Catat output yang dicetak script, lalu lanjut ke bagian 2.

Yang dibuat bootstrap (persisten, tidak ikut terhapus saat destroy): bucket state (versioning, SSE, HTTPS-only, Block Public Access, `prevent_destroy`), bucket backup, OIDC provider, role `centaurikos-github-deploy<suffix>`, secret SSM `/centaurikos/demo/*`, topic SNS `centaurikos-alerts`, budget `centaurikos-monthly<suffix>` ($3/$5/$10 + forecast). `<suffix>` adalah nilai `NAME_SUFFIX`, kosong untuk stack pertama (lihat [Stack kedua di region lain](#stack-kedua-di-region-lain)).

Secret dibuat dengan `ephemeral random_password` + `value_wo`, jadi **tidak tersimpan di state Terraform maupun plan**. Rotasi: naikkan `secrets_version` (mis. `TF_VAR_secrets_version=2`), jalankan bootstrap, lalu Deploy. Deploy mengirim master password baru ke Aurora (versi write-only mengikuti `secrets_version`) dan menyinkronkan password app user. Rotasi JWT secret membuat semua user harus login ulang.

Role deploy hanya boleh membuat role Lambda dengan permissions boundary `centaurikos-lambda-boundary<suffix>` (log, media `uploads/*`, network interface VPC), sehingga tidak bisa dipakai untuk menaikkan hak akses.

### Stack kedua di region lain

Stack kedua (mis. Jakarta di samping Sydney) bisa hidup di akun AWS yang sama. Isi `NAME_SUFFIX` (tanda `-` lalu 1–8 huruf kecil/angka, mis. `-jkt`) dan pakai region yang **berbeda**:

```bash
NAME_SUFFIX=-jkt ALERT_EMAIL=email-kamu@example.com AWS_REGION=ap-southeast-3 scripts/deployment/bootstrap.sh
```

- Suffix ditempel di nama yang berlaku se-akun: bucket state, backup, frontend, dan media; role deploy dan role Lambda; permissions boundary; budget; OAC, CloudFront Function, dan comment distribusi; dashboard. Nama regional (Lambda, Aurora, alarm, log group, SSM, SNS) tidak berubah.
- `NAME_SUFFIX` yang sama wajib dipakai di setiap `bootstrap.sh`, `deploy.sh`, dan `destroy.sh` untuk stack itu. Kosong = stack pertama. Jangan ganti suffix pada stack yang sudah ada.
- GitHub Actions menunjuk satu stack pada satu waktu: ganti `AWS_REGION`, `AWS_DEPLOY_ROLE_ARN`, dan `NAME_SUFFIX` bersamaan, atau jalankan script secara lokal. Variable `CLOUDFRONT_CUSTOM_DOMAIN` dan `CLOUDFRONT_CERTIFICATE_ARN` juga ikut: kosongkan (hapus) selama domain masih dipakai stack lain. Saat kembali ke stack pertama, hapus `NAME_SUFFIX`.
- Custom domain tidak bisa dipasang di dua distribusi CloudFront sekaligus.
- Budget kedua menghitung biaya seluruh akun, sama seperti yang pertama, jadi alert-nya ganda.

## 2. Konfigurasi GitHub (sekali)

**Repository variables** (Settings → Secrets and variables → Actions → *Variables*, bukan secrets):

| Variable | Nilai |
| --- | --- |
| `AWS_REGION` | `region` dari output bootstrap (`ap-southeast-2` untuk Sydney) |
| `AWS_ACCOUNT_ID` | account ID dari output bootstrap |
| `AWS_DEPLOY_ROLE_ARN` | `deploy_role_arn` dari output bootstrap |
| `NAME_SUFFIX` | suffix dari output bootstrap; tidak perlu dibuat untuk stack pertama |

Variable environment `aws-demo` mengalahkan variable repository. Jika variable di atas juga dibuat di environment, atur `NAME_SUFFIX` di tempat yang sama.

Tidak ada AWS access key di GitHub. Workflow memakai OIDC dan kredensial sementara.

**Environment** `aws-demo` (Settings → Environments → New environment):

- *Required reviewers*: maintainer (`nomedcode`). Setiap deploy/destroy menunggu approval.
- *Deployment branches and tags*: **Selected branches** → `main` saja.
**OIDC subject dengan branch (wajib, sekali).** Subject default GitHub untuk job ber-environment tidak memuat branch. Role AWS hanya percaya subject `repo:nomedcode@70189601/CentauriKos@1480237325:environment:aws-demo:ref:refs/heads/main`, jadi atur template subject repo agar memuat `ref`:

```bash
echo '{"use_default":false,"use_immutable_subject":true,"include_claim_keys":["repo","context","ref"]}' |
  gh api -X PUT repos/nomedcode/CentauriKos/actions/oidc/customization/sub --input -
gh api repos/nomedcode/CentauriKos/actions/oidc/customization/sub   # cek hasilnya
```

Tanpa pengaturan ini role tidak bisa di-assume (fail closed). Template berlaku untuk semua job OIDC di repo ini. Format subject `…:ref:refs/heads/main` mengikuti pola dokumentasi GitHub; jika deploy pertama gagal dengan `Not authorized to perform sts:AssumeRoleWithWebIdentity`, cek klaim `sub` sebenarnya di log job dan sesuaikan `infra/bootstrap/iam.tf`.

Lapisan lain: aturan branch environment ini dan `if: github.ref == 'refs/heads/main'` di workflow.

**Branch protection / ruleset untuk `main`** (Settings → Rules → Rulesets, atau Branches):

- Require a pull request before merging, minimal 1 approval.
- Require status checks: `Backend (typecheck, unit tests, build)`, `Migrations + DB init (MySQL 8.0)`, `Migrations + DB init (MySQL 8.4)`, `Frontend build`, `Terraform + deployment scripts`.
- Block force pushes, restrict deletions.

Repo ini publik, jadi rulesets dan environment protection tersedia di paket GitHub Free.

Keamanan workflow: tidak ada `pull_request_target`; CI untuk PR tidak punya `id-token` dan tidak bisa assume role AWS; deploy/destroy hanya `workflow_dispatch` dari `main`.

## 3. Deploy

GitHub → Actions → **Deploy** → Run workflow (branch `main`), mode `fresh`. Setujui di environment `aws-demo`.

Urutan yang dijalankan `scripts/deployment/deploy.sh`:

1. Validasi input, cek account ID.
2. Build backend (`dist/lambda.mjs`, `dist/init.mjs`, `dist/database/`) dan frontend.
3. `terraform plan -out=tfplan`, lalu `terraform apply tfplan` (persis plan yang sudah dibuat).
4. Baca secret dari SSM (di-mask di log), set environment dan kode kedua Lambda, publish version baru.
5. Invoke Lambda init (`centaurikos-db-init`): tunggu Aurora, buat app user (hanya DML), baseline + migration, seed admin & demo. **Jika gagal, rollout berhenti** dan versi lama tetap melayani.
6. Pindahkan alias `live` API ke version baru.
7. Upload frontend ke S3 (`assets/` immutable, sisanya `no-cache`), invalidasi `/index.html`.
8. Smoke test lewat CloudFront, lalu ringkasan (URL, version, perintah rollback) di Job Summary.

Deploy ulang aman: resource sehat tidak dibuat ulang, data database dipertahankan, migration yang sudah jalan dilewati, seed hanya menambah yang belum ada.

Login setelah deploy: admin = `/centaurikos/demo/admin-email` + `/centaurikos/demo/admin-password`; akun demo (`pencari@kost.local`, `pemilik@kost.local`, …) memakai `/centaurikos/demo/demo-password`:

```bash
aws ssm get-parameter --name /centaurikos/demo/demo-password --with-decryption --query Parameter.Value --output text
```

Deploy lokal (opsional, butuh role/izin yang sama): `scripts/deployment/deploy.sh` (atau `--plan-only` untuk melihat plan saja).

### Update aplikasi dan infrastruktur

Merge ke `main`, lalu jalankan **Deploy** lagi. Perubahan Terraform, migration baru, backend, dan frontend ikut dalam satu run, dengan urutan di atas (migration selalu sebelum kode baru menerima traffic).

### Rollback aplikasi

Database tidak di-rollback otomatis. Untuk kode backend, arahkan alias kembali ke version sebelumnya (tercantum di Job Summary):

```bash
aws lambda update-alias --function-name centaurikos-api --name live --function-version <PREVIOUS_VERSION>
```

Ini aman selama migration bersifat backward-compatible (lihat [panduan migration](setup.md#migrations)). Frontend: deploy ulang commit sebelumnya (revert di `main`, lalu Deploy).

## 4. Destroy

GitHub → Actions → **Destroy**, ketik `destroy centaurikos`, pilih mode:

| Mode | Yang terjadi |
| --- | --- |
| `backup` (default) | Snapshot cluster `centaurikos-backup-<stamp>` dibuat dan diverifikasi `available`; media disalin ke `s3://centaurikos-backups-<account><suffix>/media/<stamp>/` dan jumlah objek dicocokkan; manifest di `backups/<stamp>.json`. **Baru setelah semua lolos**, infrastruktur aplikasi dihapus. |
| `clean` | Infrastruktur aplikasi, database, dan media langsung dihapus. Data hilang permanen. |

Tidak pernah dihapus: bucket state & backup, OIDC provider, role deploy, secret SSM, budget, topic SNS. Di akhir, script mengecek sisa resource dan menampilkan snapshot yang masih tersimpan (berbayar).

CloudFront dan network interface Lambda di VPC bisa butuh 15–30 menit untuk dilepas; timeout workflow 120 menit.

## 5. Redeploy

**Fresh:** jalankan **Deploy** mode `fresh`. Database baru, migration lengkap, data demo deterministik, smoke test.

**Restore:** jalankan **Deploy** mode `restore`, isi `snapshot` (mis. `centaurikos-backup-20261207-010000`) dan `media_backup` (mis. `20261207-010000`). Hanya bisa ke environment kosong (setelah destroy). Database dibuat dari snapshot, media disalin balik, migration yang tertunda diterapkan, **tanpa seed demo** (data hasil restore tidak ditimpa).

Setelah redeploy, **URL CloudFront bisa berubah** (tanpa custom domain).

## 6. Monitoring

- Dashboard CloudWatch `centaurikos<suffix>`: Lambda (invocations, errors, throttles, duration), HTTP API (4xx, 5xx, latency), Aurora (`ServerlessDatabaseCapacity`, `DatabaseConnections`).
- Alarm ke SNS email: `centaurikos-api-errors`, `centaurikos-api-throttles`, `centaurikos-api-5xx`, `centaurikos-aurora-not-pausing` (Aurora tidak pernah 0 ACU selama 6 jam).
- Log (retensi 7 hari): `/aws/lambda/centaurikos-api`, `/aws/lambda/centaurikos-db-init`, `/aws/apigateway/centaurikos-api` (tanpa header, jadi token tidak tercatat).
- Budget alert adalah **notifikasi**, bukan batas pengeluaran.

### Memverifikasi auto-pause

Setelah tidak ada request selama >5 menit, `ServerlessDatabaseCapacity` harus turun ke 0:

```bash
aws cloudwatch get-metric-statistics --namespace AWS/RDS --metric-name ServerlessDatabaseCapacity \
  --dimensions Name=DBClusterIdentifier,Value=centaurikos-aurora --statistics Minimum \
  --start-time "$(date -u -d '-2 hours' +%FT%TZ)" --end-time "$(date -u +%FT%TZ)" --period 300
```

Request berikutnya (mis. `/api/config`) membangunkan Aurora dalam ~15 detik. Jangan klaim auto-pause berfungsi sebelum nilai 0 terlihat.

## 7. Recovery migration gagal

Deploy berhenti sebelum traffic dipindah; versi lama tetap jalan. Lihat log `/aws/lambda/centaurikos-db-init`. Karena DDL MySQL tidak transactional, sebagian statement mungkin sudah diterapkan. Perbaiki dengan **migration baru** yang idempoten atau tambahkan koreksi di PR, lalu deploy lagi. Prosedur detail: [setup.md](setup.md#recovering-from-a-failed-migration).

## 8. Troubleshooting

| Gejala | Penyebab / solusi |
| --- | --- |
| Request pertama lambat (~15 s) | Aurora resume dari 0 ACU. Normal. |
| `Cannot connect to the database as the master user` | Password master di SSM berbeda dari cluster (mis. setelah rotasi tanpa deploy). Deploy ulang setelah bootstrap. |
| Alarm `aurora-not-pausing` | Ada koneksi terbuka atau polling. Cek `DatabaseConnections`; pastikan tidak ada skrip/monitor yang memanggil API terus-menerus. |
| Deploy gagal di `terraform apply` karena reserved concurrency | Kuota akun kecil (10). Biarkan `api_reserved_concurrency = null`. |
| Upload foto gagal (CORS) | URL CloudFront berubah setelah redeploy; deploy ulang (CORS mengikuti distribusi baru). |
| Destroy lama di subnet/security group | Network interface Lambda masih dilepas AWS; tunggu, jalankan ulang Destroy bila timeout. |
| `Restore only into an empty environment` | Jalankan Destroy dulu (mode backup jika data masih dibutuhkan). |

## 9. Status verifikasi

| Pengecekan | Status |
| --- | --- |
| Unit test backend, typecheck, build | Lokal: lulus |
| Integration test migration + init Lambda (MySQL 8.0 dan 8.4) | Lokal: lulus |
| Bundle `dist/init.mjs` dijalankan end-to-end ke MySQL | Lokal: lulus |
| `terraform fmt` + `validate` kedua root, ShellCheck, actionlint | Lokal: lulus |
| Deploy dan smoke test Sydney (`ap-southeast-2`) | Lulus pada 7 Desember 2026. Pencarian publik memuat 40 listing dalam empat batch (12 + 12 + 12 + 4). Semua 207 foto katalog mengembalikan HTTP 200. [Pencarian Sydney](https://d3ovble3idttxm.cloudfront.net/search) |
| Booking hingga pembayaran demo | Lulus di localhost dengan MySQL 8.4 pada 8 Desember 2026. Pencari mengajukan booking, pemilik menyetujui, dan **Bayar (Demo)** menghasilkan status `paid` pada booking dan pembayaran. |
| Booking hingga pembayaran demo di AWS Sydney | Lulus. Pemilik menyetujui booking #34 (`KS261207760DFE56`) untuk Kamar Standar di Kos Cengkareng 1, 15 Februari sampai 15 Maret 2027. Pencari melihat **Pembayaran berhasil** untuk Rp1.486.250 via DEMO QRIS. Halaman pemilik menampilkan **Lunas** setelah dimuat ulang. [Detail booking #34](https://d3ovble3idttxm.cloudfront.net/bookings/34) |
| Pengajuan dan penolakan penarikan di AWS Sydney | Lulus pada 8 Desember 2026. Setelah pemilik mengajukan Rp50.000, saldo tersedia turun dari Rp46.050.000 ke Rp46.000.000. Admin menolak permintaan dengan alasan `Uji E2E Sydney`. Riwayat menampilkan **Ditolak**, saldo tersedia kembali ke Rp46.050.000, dan nominal yang sedang diproses kembali ke Rp0. [Riwayat penarikan](https://d3ovble3idttxm.cloudfront.net/console/owner/balance) |
| Auto-pause Aurora di AWS Sydney | Lulus pada 8 Desember 2026. Cluster `centaurikos-aurora` memakai rentang 0 sampai 2 ACU dengan auto-pause setelah 300 detik idle. Dalam enam jam pengamatan, CloudWatch mencatat nilai maksimum `ServerlessDatabaseCapacity` writer sebesar 0 ACU pada 41 dari 72 interval lima menit. Interval 0 ACU terbaru mulai pukul 02.34 WIB. [Dashboard CloudWatch Sydney](https://ap-southeast-2.console.aws.amazon.com/cloudwatch/home?region=ap-southeast-2#dashboards:name=centaurikos) |
| Uji restore backup terpisah di AWS Sydney | Lulus pada 8 Desember 2026. Snapshot `centaurikos-backup-20261207-194603` dan media `20261207-194603` berhasil dipulihkan. Booking #34 dan pembayaran demo Rp1.486.250 berstatus `paid`. Penarikan #2 sebesar Rp50.000 berstatus `rejected`. Seluruh 238 objek cocok berdasarkan key, ukuran, dan checksum CRC32. Path foto #32 di database mengarah ke objek yang dipulihkan. AWS mengonfirmasi cluster, writer, bucket, security group, secret, dan backup otomatis sementara sudah dihapus. Snapshot dan media sumber tetap tersedia. |
| Pencairan penarikan demo di AWS Sydney | Lulus pada 8 Desember 2026. Penarikan Rp50.000 tampil sebagai **Ditransfer** di riwayat pemilik dan admin dengan referensi simulasi `DEMO-SYDNEY-PAYOUT-20261208`. Saldo tersedia turun dari Rp46.050.000 ke Rp46.000.000 dan tetap Rp46.000.000 setelah konfirmasi. Nominal yang sedang diproses kembali dari Rp50.000 ke Rp0, dan total yang sudah ditarik naik dari Rp1.000.000 ke Rp1.050.000. [Riwayat pemilik](https://d3ovble3idttxm.cloudfront.net/console/owner/balance) · [Riwayat admin](https://d3ovble3idttxm.cloudfront.net/console/admin/withdrawals?status=paid) |
| Destroy → Deploy mode `restore` → smoke test di AWS Sydney | Menunggu verifikasi di AWS. |

### Impor katalog Sydney

Pada 7 Desember 2026, impor dari `demo.zip` menambahkan 40 listing dan menonaktifkan 12 listing awal sambil mempertahankan 32 booking lama. Impor memakai paket sementara Lambda `centaurikos-db-init`. Setelah verifikasi, maintainer memulihkan kode init sebelumnya.

Kode importer tersimpan di commit lokal `8caf5a2` pada branch `archive/sydney-demo-catalog-import`. Untuk menjalankan impor lagi, siapkan paket init khusus yang memuat `database/demo/kos.json` dan foto di `database/demo/photos/`. Build standar hanya menyalin schema, data wilayah, dan migrasi. [Build Lambda](../backend/build.ts)
