const express = require('express');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { requireAuth } = require('../middleware/auth');
const cups = require('../services/cups');
const { filePath } = require('../services/pdf');

const prisma = new PrismaClient();
const router = express.Router();
router.use(requireAuth);

const ACTIVE = ['QUEUED', 'PRINTING'];
const publicJob = (j) => ({
  id: j.id,
  documentId: j.documentId,
  status: j.status,
  copies: j.copies,
  colour: j.colour,
  createdAt: j.createdAt,
  updatedAt: j.updatedAt,
});

// Reconciles this user's active jobs with CUPS. A job CUPS no longer lists is marked COMPLETED.
// Every write is scoped to userId.
async function syncActive(userId) {
  const active = await prisma.printJob.findMany({
    where: { userId, status: { in: ACTIVE }, cupsJobId: { not: null } },
  });
  if (active.length === 0) return;
  const live = await cups.activeJobIds();
  const done = active.filter((j) => !live.has(j.cupsJobId)).map((j) => j.id);
  if (done.length) {
    await prisma.printJob.updateMany({ where: { id: { in: done }, userId }, data: { status: 'COMPLETED' } });
  }
}

router.post('/', async (req, res, next) => {
  try {
    const documentId = Number(req.body.documentId);
    if (!Number.isInteger(documentId)) return res.status(400).json({ error: 'Invalid document' });

    const doc = await prisma.document.findFirst({ where: { id: documentId, userId: req.user.id } });
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const printer = await cups.printerStatus();
    if (!printer.online) return res.status(503).json({ error: 'Printer is offline' });

    try {
      fs.accessSync(filePath(doc.storedName), fs.constants.R_OK);
    } catch {
      return res.status(500).json({ error: 'Stored file is missing' });
    }

    let cupsJobId;
    try {
      cupsJobId = await cups.submitJob({
        storedName: doc.storedName,
        title: doc.originalName,
        copies: doc.copies,
        colour: doc.colour,
      });
    } catch (e) {
      console.error('CUPS submit failed:', e.message);
      return res.status(502).json({ error: 'Print submission failed' });
    }

    let job;
    try {
      job = await prisma.printJob.create({
        data: {
          userId: req.user.id,
          documentId: doc.id,
          cupsJobId,
          status: 'QUEUED',
          copies: doc.copies,
          colour: doc.colour,
        },
      });
    } catch (e) {
      // Do not leave an untracked print running: withdraw the CUPS job we just created.
      await cups.cancelJob(cupsJobId).catch((c) => console.error('Rollback cancel failed:', c.message));
      return next(e);
    }
    res.status(201).json({ job: publicJob(job) });
  } catch (e) {
    next(e);
  }
});

router.get('/', async (req, res, next) => {
  try {
    await syncActive(req.user.id).catch((e) => console.error('CUPS sync failed:', e.message));
    const jobs = await prisma.printJob.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ jobs: jobs.map(publicJob) });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
    await syncActive(req.user.id).catch((e) => console.error('CUPS sync failed:', e.message));
    const job = await prisma.printJob.findFirst({ where: { id, userId: req.user.id } });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job: publicJob(job) });
  } catch (e) {
    next(e);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });

    const job = await prisma.printJob.findFirst({ where: { id, userId: req.user.id } });
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (!ACTIVE.includes(job.status) || !job.cupsJobId) {
      return res.status(409).json({ error: 'Job cannot be cancelled' });
    }

    try {
      await cups.cancelJob(job.cupsJobId);
    } catch {
      // CUPS refuses cancellation once a job has finished. Reconcile instead of claiming success.
      await syncActive(req.user.id).catch(() => {});
      const current = await prisma.printJob.findFirst({ where: { id, userId: req.user.id } });
      return res.status(409).json({ error: 'Job already finished or could not be cancelled', job: publicJob(current) });
    }

    const updated = await prisma.printJob.update({ where: { id }, data: { status: 'CANCELLED' } });
    res.json({ job: publicJob(updated) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
