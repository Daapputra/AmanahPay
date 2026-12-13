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
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
  }).format(new Date(value));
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
