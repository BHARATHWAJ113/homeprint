const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { PDFDocument } = require('pdf-lib');

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PAGES = 200;
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'storage', 'uploads'));

fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o700 });

// Checks the file signature, parses the PDF and returns its page count.
// Rejects encrypted PDFs because they cannot be safely counted or printed.
async function validatePdf(buffer) {
  if (buffer.length === 0 || buffer.length > MAX_BYTES) throw new ValidationError('File must be between 1 byte and 10 MB');
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new ValidationError('File is not a valid PDF');
  let pages;
  try {
    // pdf-lib parses page tree lazily, so the page count must be read inside the try.
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    pages = doc.getPageCount();
  } catch {
    throw new ValidationError('PDF could not be read or is encrypted');
  }
  if (pages < 1 || pages > MAX_PAGES) throw new ValidationError(`PDF must have 1-${MAX_PAGES} pages`);
  return pages;
}

// Saves bytes under a server-generated random name. Returns the stored name.
function storeFile(buffer) {
  const storedName = `${crypto.randomUUID()}.pdf`;
  fs.writeFileSync(path.join(UPLOAD_DIR, storedName), buffer, { mode: 0o600, flag: 'wx' });
  return storedName;
}

function filePath(storedName) {
  if (!/^[0-9a-f-]{36}\.pdf$/.test(storedName)) throw new Error('Invalid stored name');
  return path.join(UPLOAD_DIR, storedName);
}

class ValidationError extends Error {}

module.exports = { validatePdf, storeFile, filePath, ValidationError, MAX_BYTES, UPLOAD_DIR };
