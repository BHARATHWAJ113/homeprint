const express = require('express');
const multer = require('multer');
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const { validatePdf, storeFile, MAX_BYTES, ValidationError } = require('../services/pdf');

const prisma = new PrismaClient();
const router = express.Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') return cb(new ValidationError('Only PDF files are allowed'));
    cb(null, true);
  },
});

const publicDoc = (d) => ({
  id: d.id,
  originalName: d.originalName,
  sizeBytes: d.sizeBytes,
  pageCount: d.pageCount,
  copies: d.copies,
  colour: d.colour,
  sides: d.sides,
  createdAt: d.createdAt,
});

// POST /api/documents — multipart field "file"
router.post('/', (req, res, next) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err instanceof ValidationError) return res.status(400).json({ error: err.message });
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File exceeds 10 MB' });
      return res.status(400).json({ error: 'Upload failed' });
    }
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    try {
      const pageCount = await validatePdf(req.file.buffer);
      const originalName = req.file.originalname.replace(/[^\w .()-]/g, '_').slice(0, 255);
      const storedName = storeFile(req.file.buffer);
      const doc = await prisma.document.create({
        data: { userId: req.user.id, originalName, storedName, sizeBytes: req.file.size, pageCount },
      });
      res.status(201).json({ document: publicDoc(doc) });
    } catch (e) {
      if (e instanceof ValidationError) return res.status(400).json({ error: e.message });
      next(e);
    }
  });
});

router.get('/', async (req, res, next) => {
  try {
    const docs = await prisma.document.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
    res.json({ documents: docs.map(publicDoc) });
  } catch (e) {
    next(e);
  }
});

// Print settings. Only single-sided is supported in this phase.
router.patch('/:id/settings', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const copies = Number(req.body.copies);
    const colour = Boolean(req.body.colour);
    const sides = req.body.sides === undefined ? 'single' : req.body.sides;
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
    if (!Number.isInteger(copies) || copies < 1 || copies > 20) return res.status(400).json({ error: 'Copies must be 1-20' });
    if (sides !== 'single') return res.status(400).json({ error: 'Only single-sided printing is supported' });

    // updateMany with userId scopes the write to the owner; count 0 means not found or not owned.
    const result = await prisma.document.updateMany({
      where: { id, userId: req.user.id },
      data: { copies, colour, sides },
    });
    if (result.count === 0) return res.status(404).json({ error: 'Document not found' });
    const doc = await prisma.document.findUnique({ where: { id } });
    res.json({ document: publicDoc(doc) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
