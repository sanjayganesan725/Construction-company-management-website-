const express = require('express');
const {
  getMaterialPurchases,
  createMaterialPurchase,
  payMaterialDue,
  deleteMaterialPurchase,
} = require('../controllers/materialController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', getMaterialPurchases);
router.post('/', createMaterialPurchase);
router.post('/:id/pay', payMaterialDue);
router.delete('/:id', authorize('admin'), deleteMaterialPurchase);

module.exports = router;
