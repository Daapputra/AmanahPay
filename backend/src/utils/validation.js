function sanitizeText(value, maxLen = 255) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPositiveNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0;
}

function isStrongPassword(password) {
  return typeof password === 'string' && password.length >= 8;
}

function isValidNik(nik) {
  if (!nik) return true; // optional when not updated
  return /^\d{16}$/.test(String(nik).trim());
}

module.exports = {
  sanitizeText,
  isValidEmail,
  isValidPositiveNumber,
  isStrongPassword,
  isValidNik,
};
