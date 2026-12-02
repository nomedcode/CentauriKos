import { Link as RouterLink } from 'react-router-dom'
import { Box, Container, Divider, Link, Stack, Typography } from '@mui/material'

const APP = 'Centauri Kos'
export const CONTACT = 'support@centauri-kos.example'
const UPDATED = '2 Desember 2026'

const TERMS = [
  ['Tentang layanan', [
    `${APP} adalah platform yang mempertemukan pencari kos dengan pemilik kos. ${APP} menyediakan sarana untuk mencari kos, mengajukan sewa, dan membayar sewa secara online. ${APP} bukan pemilik maupun pengelola kos yang ditampilkan.`,
    'Dengan membuat akun atau menggunakan layanan ini, kamu menyetujui Syarat & Ketentuan ini. Jika tidak setuju, mohon tidak menggunakan layanan.',
  ]],
  ['Akun', [
    'Kamu wajib memberikan data yang benar dan terbaru, termasuk nama, email, dan nomor HP. Satu akun hanya untuk satu orang.',
    'Kamu bertanggung jawab menjaga kerahasiaan kata sandi dan atas semua aktivitas yang terjadi di akunmu.',
    `${APP} berhak menonaktifkan akun yang melanggar ketentuan ini, memberikan data palsu, atau menyalahgunakan layanan.`,
  ]],
  ['Ketentuan untuk pencari kos', [
    'Pengajuan sewa bukan jaminan kamar tersedia. Pengajuan baru berlaku setelah disetujui pemilik kos.',
    'Setelah pengajuan disetujui, pembayaran harus dilakukan sebelum batas waktu yang ditampilkan. Jika lewat, pengajuan otomatis kedaluwarsa dan kamar dapat disewakan ke orang lain.',
    'Total pembayaran terdiri dari biaya sewa dan biaya layanan platform. Besarnya biaya layanan ditampilkan sebelum kamu mengajukan sewa.',
    'Pengajuan dapat dibatalkan tanpa biaya selama belum dibayar.',
    'Ulasan harus jujur, berdasarkan pengalaman nyata, dan tidak mengandung kata-kata kasar, SARA, atau data pribadi orang lain.',
  ]],
  ['Ketentuan untuk pemilik kos', [
    'Kamu menjamin berhak menyewakan kos yang kamu daftarkan, serta bahwa foto, harga, fasilitas, dan informasi lainnya akurat.',
    'Kamu wajib menjaga data ketersediaan kamar tetap benar dan menanggapi pengajuan sewa dalam waktu yang wajar.',
    'Penyewa yang sudah membayar berhak menempati kamar sesuai periode sewa. Pemilik tidak boleh meminta pembayaran tambahan di luar platform untuk sewa yang sudah dibayar.',
    'Pendapatan sewa dicatat sebagai saldo dan dapat ditarik ke rekening bank atas nama yang kamu daftarkan, dengan nominal minimal yang berlaku. Penarikan diproses manual oleh admin.',
    `${APP} berhak menangguhkan kos yang informasinya menyesatkan atau mendapat banyak keluhan.`,
  ]],
  ['Pembayaran', [
    'Pembayaran dilakukan melalui QRIS yang diproses oleh penyedia layanan pembayaran pihak ketiga. Pembayaran dianggap berhasil setelah terkonfirmasi oleh penyedia pembayaran.',
    `Dana dari penyewa diterima oleh ${APP} lalu diteruskan ke pemilik kos melalui mekanisme penarikan saldo.`,
    'Biaya layanan platform tidak dapat dikembalikan kecuali ditentukan lain oleh admin.',
    'Pembatalan atau sengketa setelah pembayaran diselesaikan antara penyewa dan pemilik kos dengan bantuan admin. Pengembalian dana, jika disetujui, dilakukan ke rekening yang diberikan penyewa.',
  ]],
  ['Larangan', [
    'Menggunakan layanan untuk penipuan, transaksi di luar platform untuk menghindari biaya, atau kegiatan yang melanggar hukum.',
    'Mengunggah konten yang melanggar hak cipta, pornografi, atau menyinggung SARA.',
    'Mengganggu, meretas, atau mencoba mengakses sistem dan data pengguna lain tanpa izin.',
  ]],
  ['Batasan tanggung jawab', [
    `${APP} berupaya menjaga layanan berjalan baik, namun tidak menjamin layanan selalu bebas gangguan. ${APP} tidak bertanggung jawab atas kondisi fisik kos, perilaku pengguna lain, atau kerugian tidak langsung yang timbul dari penggunaan layanan, sejauh diizinkan hukum yang berlaku.`,
  ]],
  ['Perubahan ketentuan', [
    'Ketentuan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir tercantum di bagian atas halaman. Dengan tetap menggunakan layanan setelah perubahan, kamu dianggap menyetujui ketentuan yang baru.',
  ]],
  ['Hukum yang berlaku', [
    'Ketentuan ini tunduk pada hukum Republik Indonesia. Perselisihan akan diupayakan diselesaikan secara musyawarah terlebih dahulu.',
  ]],
]

const PRIVACY = [
  ['Data yang kami kumpulkan', [
    'Data akun: nama, email, nomor HP, peran (pencari atau pemilik kos), dan kata sandi yang disimpan dalam bentuk terenkripsi (hash).',
    'Data pemilik kos: informasi dan foto kos, tipe kamar dan harga, serta data rekening bank (nama bank, nomor rekening, nama pemilik rekening) untuk penarikan saldo.',
    'Data transaksi: pengajuan sewa, tanggal dan durasi sewa, catatan untuk pemilik, nominal pembayaran, status pembayaran, serta nama pembayar dan nama bank atau e-wallet yang dikirimkan oleh penyedia pembayaran.',
    'Konten yang kamu buat: ulasan, rating, dan daftar kos favorit.',
    'Email yang kamu daftarkan untuk menerima kabar terbaru. Kamu bisa berhenti berlangganan kapan saja dengan menghubungi kami.',
    'Data teknis: cookie sesi untuk menjaga kamu tetap masuk, serta log server standar seperti alamat IP dan waktu akses.',
  ]],
  ['Cara kami menggunakan data', [
    'Menjalankan layanan: membuat akun, menampilkan kos, memproses pengajuan sewa, pembayaran, dan penarikan saldo.',
    'Menghubungkan penyewa dan pemilik kos terkait sewa yang sedang berjalan.',
    'Menjaga keamanan, mencegah penipuan, dan menindak pelanggaran Syarat & Ketentuan.',
    'Menyusun statistik agregat untuk meningkatkan layanan.',
  ]],
  ['Data yang dibagikan', [
    'Ke pemilik kos: nama, email, nomor HP, dan catatan dari penyewa yang mengajukan sewa di kosnya.',
    'Ke penyewa: nama pemilik kos, dan nomor HP pemilik setelah sewa dibayar.',
    'Ke publik: nama dan ulasan yang kamu tulis ditampilkan di halaman kos.',
    'Ke penyedia pembayaran: nomor referensi dan nominal transaksi untuk memproses pembayaran QRIS.',
    'Ke pihak berwenang: jika diwajibkan oleh hukum.',
    'Kami tidak menjual data pribadimu kepada pihak mana pun.',
  ]],
  ['Cookie', [
    'Kami hanya menggunakan cookie sesi yang diperlukan agar kamu tetap masuk. Kami tidak menggunakan cookie iklan atau pelacak pihak ketiga.',
  ]],
  ['Penyimpanan dan keamanan', [
    'Data disimpan selama akunmu aktif dan selama diperlukan untuk kewajiban hukum, pencatatan transaksi, atau penyelesaian sengketa.',
    'Kami menerapkan langkah keamanan yang wajar, seperti enkripsi kata sandi dan pembatasan akses data sesuai peran pengguna. Namun tidak ada sistem yang sepenuhnya aman.',
  ]],
  ['Hak kamu', [
    'Mengakses dan memperbarui data profil kapan saja melalui halaman Profil.',
    `Meminta salinan atau penghapusan data dengan menghubungi ${CONTACT}. Data transaksi tertentu mungkin tetap kami simpan sesuai kewajiban hukum.`,
    'Menarik persetujuan dengan berhenti menggunakan layanan dan meminta penghapusan akun.',
  ]],
  ['Perubahan kebijakan', [
    'Kebijakan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan terakhir tercantum di bagian atas halaman.',
  ]],
]

function LegalPage({ title, intro, sections, other }) {
  return (
    <Box sx={{ bgcolor: 'background.paper', minHeight: '100%' }}>
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 7 } }}>
        <Typography component="h1" sx={{ fontSize: { xs: 30, md: 40 }, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>Terakhir diperbarui {UPDATED}</Typography>
        <Typography sx={{ mt: 3 }}>{intro}</Typography>
        <Stack spacing={4} sx={{ mt: 4 }}>
          {sections.map(([heading, items], i) => (
            <Box key={heading} component="section">
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>{i + 1}. {heading}</Typography>
              <Box component="ul" sx={{ m: 0, pl: 3, '& li': { mb: 1, color: 'text.secondary', lineHeight: 1.7 } }}>
                {items.map((t) => <li key={t}>{t}</li>)}
              </Box>
            </Box>
          ))}
          <Box component="section">
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>{sections.length + 1}. Kontak</Typography>
            <Typography color="text.secondary">Pertanyaan tentang halaman ini dapat dikirim ke <Link href={`mailto:${CONTACT}`}>{CONTACT}</Link>.</Typography>
          </Box>
        </Stack>
        <Divider sx={{ my: 4 }} />
        <Typography variant="body2" color="text.secondary">Baca juga <Link component={RouterLink} to={other.to}>{other.label}</Link>.</Typography>
      </Container>
    </Box>
  )
}

export function Terms() {
  return (
    <LegalPage
      title="Syarat & Ketentuan"
      intro={`Syarat & Ketentuan ini mengatur penggunaan layanan ${APP} oleh pencari kos, pemilik kos, dan pengunjung.`}
      sections={TERMS}
      other={{ to: '/privacy', label: 'Kebijakan Privasi' }}
    />
  )
}

export function Privacy() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      intro={`Kebijakan Privasi ini menjelaskan data apa yang dikumpulkan ${APP}, bagaimana data tersebut digunakan, dan hak kamu atas data pribadimu.`}
      sections={PRIVACY}
      other={{ to: '/terms', label: 'Syarat & Ketentuan' }}
    />
  )
}
