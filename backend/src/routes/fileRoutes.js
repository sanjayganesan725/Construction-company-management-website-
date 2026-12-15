const express = require('express');
const { streamFile } = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.get('/:id', protect, streamFile);

module.exports = router;
