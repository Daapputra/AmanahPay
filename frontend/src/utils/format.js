export function formatIDR(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

/**
 * Ekstrak digit murni dari string input (mis. "2.500.000" -> 2500000).
 */
export function parseDigitsToNumber(rawValue) {
  const digits = String(rawValue ?? '').replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10);
}

/**
 * Format input angka ke pemisah ribuan titik khas Indonesia secara real-time
 * (mis. "500000" -> "500.000", "2500000" -> "2.500.000", "" -> "").
 */
export function formatThousandID(rawValue) {
  const digits = String(rawValue ?? '')
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '');
  if (!digits) return '';
  if (digits === '0') return '0';
  return new Intl.NumberFormat('id-ID').format(parseInt(digits, 10));
}

export const ZISWAF_TYPE_LABELS = {
  zakat: 'Zakat',
  infak: 'Infak',
  sedekah: 'Sedekah',
  wakaf: 'Wakaf',
};

export function groupCategoriesByType(categories = []) {
  const order = ['zakat', 'infak', 'sedekah', 'wakaf'];
  return order
    .map((type) => ({
      type,
      label: ZISWAF_TYPE_LABELS[type] || type.toUpperCase(),
      items: categories.filter((c) => c.ziswaf_type === type),
    }))
    .filter((group) => group.items.length > 0);
}

export function formatDateTime(value) {
  if (!value) return '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
  return `${formatted} WIB`;
}

export function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

// Lokalisasi label status ke Bahasa Indonesia (nilai asli di database tetap kode bahasa Inggris)
export const STATUS_LABELS = {
  pending: 'Menunggu Verifikasi',
  verified: 'Terverifikasi',
  rejected: 'Ditolak',
  approved: 'Disetujui',
  disbursed: 'Tersalurkan',
  submitted: 'Menunggu Verifikasi',
  under_review: 'Menunggu Verifikasi',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  scheduled: 'Dijadwalkan',
};

export function statusLabel(status) {
  if (!status) return '-';
  return STATUS_LABELS[status] || status;
}

export const REQUEST_TYPE_LABELS = {
  export: 'Ekspor Data',
  deletion: 'Penghapusan Data',
};

export function requestTypeLabel(type) {
  return REQUEST_TYPE_LABELS[type] || type;
}

export const ROLE_LABELS = {
  admin: 'Admin',
  muzakki: 'Muzakki',
  mustahik: 'Mustahik',
  anonymous: 'Anonim',
};

export const AUDIT_ACTION_LABELS = {
  SYSTEM_SEED: 'Inisialisasi Sistem',
  REGISTER_USER: 'Registrasi Akun',
  LOGIN_SUCCESS: 'Login Berhasil',
  LOGIN_FAILED: 'Login Gagal',
  CHANGE_PASSWORD: 'Ubah Password',
  CREATE_TRANSACTION: 'Buat Transaksi',
  VERIFY_TRANSACTION: 'Verifikasi Transaksi',
  UPDATE_TRANSACTION_STATUS: 'Ubah Status Transaksi',
  DOWNLOAD_RECEIPT: 'Unduh Bukti Bayar',
  CREATE_ASSISTANCE_APPLICATION: 'Ajukan Bantuan',
  REVIEW_ASSISTANCE_APPLICATION: 'Tinjau Pengajuan',
  CREATE_DISTRIBUTION: 'Salurkan Dana',
  VIEW_SENSITIVE_DATA: 'Akses Data Sensitif',
  SENSITIVE_ACCESS_DENIED: 'Akses Sensitif Ditolak',
  ACCESS_DENIED_RBAC: 'Akses Ditolak (RBAC)',
  VIEW_SUPPORTING_DOCUMENT: 'Lihat Dokumen Pendukung',
  UPDATE_OWN_PROFILE: 'Perbarui Profil',
  VERIFY_MUSTAHIK_PROFILE: 'Verifikasi Mustahik',
  EXPORT_PERSONAL_DATA: 'Ekspor Data Pribadi',
  REQUEST_DATA_DELETION: 'Ajukan Hapus Data',
  PROCESS_PRIVACY_REQUEST: 'Proses Permohonan Privasi',
  UPDATE_USER_ACCESS: 'Ubah Hak Akses',
  CREATE_ZISWAF_CATEGORY: 'Tambah Program ZISWAF',
  UPDATE_ZISWAF_CATEGORY: 'Ubah Program ZISWAF',
};

export function auditActionLabel(action) {
  return AUDIT_ACTION_LABELS[action] || action;
}

export const STATUS_STYLES = {
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disbursed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  submitted: 'bg-sky-50 text-sky-700 border-sky-200',
  under_review: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};
