const crypto = require('crypto');
const env = require('../config/env');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96-bit nonce for GCM

function getKeyBuffer() {
  const hexKey = env.ENCRYPTION_KEY;
  if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error('ENCRYPTION_KEY harus berupa 64 karakter hex (32 byte) untuk AES-256-GCM');
  }
  return Buffer.from(hexKey, 'hex');
}

/**
 * Enkripsi teks sensitif menggunakan AES-256-GCM.
 * Format tersimpan: v1:<iv_hex>:<authTag_hex>:<ciphertext_hex>
 */
function encryptSensitive(plaintext) {
  if (plaintext === null || plaintext === undefined || plaintext === '') {
    return null;
  }
  const value = typeof plaintext === 'string' ? plaintext : JSON.stringify(plaintext);
  const key = getKeyBuffer();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Dekripsi ciphertext AES-256-GCM.
 */
function decryptSensitive(payload) {
  if (!payload || typeof payload !== 'string') {
    return null;
  }
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Format ciphertext tidak valid');
  }
  const [, ivHex, authTagHex, ciphertextHex] = parts;
  const key = getKeyBuffer();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function decryptJsonSensitive(payload) {
  const raw = decryptSensitive(payload);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return { summary: raw };
  }
}

/**
 * Masking nama untuk tampilan non-pribadi / admin tanpa kewenangan sensitif.
 */
function maskName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'Anonim';
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 1) return '*';
      if (part.length === 2) return `${part[0]}*`;
      return `${part[0]}${'*'.repeat(Math.min(part.length - 1, 4))}`;
    })
    .join(' ');
}

function maskNik(nik) {
  if (!nik || nik.length < 6) return '****************';
  return `${nik.slice(0, 4)}${'*'.repeat(Math.max(4, nik.length - 8))}${nik.slice(-4)}`;
}

function maskPhone(phone) {
  if (!phone || phone.length < 6) return '****';
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

function maskEmail(email) {
  if (!email || !email.includes('@')) return '***';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function generateAlias(prefix, seedNumber) {
  const code = String(seedNumber || crypto.randomInt(1000, 9999)).padStart(4, '0');
  return `${prefix}-${code}`;
}

module.exports = {
  encryptSensitive,
  decryptSensitive,
  decryptJsonSensitive,
  maskName,
  maskNik,
  maskPhone,
  maskEmail,
  generateAlias,
};
