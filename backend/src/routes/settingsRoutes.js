const express = require('express');
const {
  getSettings,
  updateSettings,
  exportBackup,
  restoreBackup,
} = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();
router.use(protect);

router.get('/', getSettings);
router.put('/', authorize('admin'), upload.single('logo'), updateSettings);
router.get('/backup', authorize('admin'), exportBackup);
router.post('/restore', authorize('admin'), restoreBackup);

module.exports = router;
