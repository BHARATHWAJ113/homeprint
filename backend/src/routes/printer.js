const express = require('express');
const { requireAuth } = require('../middleware/auth');
const cups = require('../services/cups');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    res.json({ printer: await cups.printerStatus() });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
