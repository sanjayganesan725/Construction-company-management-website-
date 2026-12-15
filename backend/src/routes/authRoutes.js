const express = require('express');
const {
  getSetupStatus,
  setupAdmin,
  login,
  getMe,
  updateProfile,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/status', getSetupStatus);
router.post('/setup', setupAdmin);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

router.get('/users', protect, authorize('admin'), listUsers);
router.post('/users', protect, authorize('admin'), createUser);
router.put('/users/:id', protect, authorize('admin'), updateUser);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);

module.exports = router;
