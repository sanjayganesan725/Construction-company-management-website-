const express = require('express');
const {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();
router.use(protect);

router.get('/', getTransactions);
router.post('/', upload.single('attachment'), createTransaction);
router.put('/:id', upload.single('attachment'), updateTransaction);
router.delete('/:id', authorize('admin'), deleteTransaction);

module.exports = router;
