const crypto = require('crypto');
const QRCode = require('qrcode');

function generateRegistrationCode() {
  const year = new Date().getUTCFullYear();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REG-${year}-${hex}`;
}

function generateQrToken() {
  return crypto.randomBytes(24).toString('hex');
}

async function generateQrDataUrl(text) {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

module.exports = {
  generateRegistrationCode,
  generateQrToken,
  generateQrDataUrl,
};
