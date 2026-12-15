const express = require('express');
const { getReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.get('/:type', protect, getReport);

module.exports = router;
