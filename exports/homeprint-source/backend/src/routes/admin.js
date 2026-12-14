const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const cups = require('../services/cups');

const prisma = new PrismaClient();
const router = express.Router();
router.use(requireAuth, requireAdmin);

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active, createdAt: u.createdAt });

router.get('/users', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({ orderBy: { id: 'asc' }, take: 500 });
    res.json({ users: users.map(publicUser) });
  } catch (e) {
    next(e);
  }
});

// Enable or disable an account. Admins cannot disable themselves.
router.patch('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
    if (typeof req.body.active !== 'boolean') return res.status(400).json({ error: 'active must be boolean' });
    if (id === req.user.id) return res.status(400).json({ error: 'You cannot change your own account' });
    const result = await prisma.user.updateMany({ where: { id }, data: { active: req.body.active } });
    if (result.count === 0) return res.status(404).json({ error: 'User not found' });
    const user = await prisma.user.findUnique({ where: { id } });
    res.json({ user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

// All users' print history, newest first.
router.get('/jobs', async (req, res, next) => {
  try {
    const jobs = await prisma.printJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { user: { select: { name: true, email: true } }, document: { select: { originalName: true, pageCount: true } } },
    });
    res.json({
      jobs: jobs.map((j) => ({
        id: j.id,
        status: j.status,
        copies: j.copies,
        colour: j.colour,
        createdAt: j.createdAt,
        userName: j.user.name,
        userEmail: j.user.email,
        fileName: j.document.originalName,
        pages: j.document.pageCount,
      })),
    });
  } catch (e) {
    next(e);
  }
});

router.get('/summary', async (req, res, next) => {
  try {
    const [users, activeUsers, jobsTotal, jobsActive] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { active: true } }),
      prisma.printJob.count(),
      prisma.printJob.count({ where: { status: { in: ['QUEUED', 'PRINTING'] } } }),
    ]);
    const printer = await cups.printerStatus();
    res.json({ users, activeUsers, jobsTotal, jobsActive, printer });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
