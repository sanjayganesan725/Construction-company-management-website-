const express = require('express');
const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehicleExpenses,
  createVehicleExpense,
  updateVehicleExpense,
  deleteVehicleExpense,
} = require('../controllers/vehicleController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', getVehicles);
router.post('/', createVehicle);
router.put('/:id', updateVehicle);
router.delete('/:id', authorize('admin'), deleteVehicle);

router.get('/expenses/list', getVehicleExpenses);
router.post('/expenses', createVehicleExpense);
router.put('/expenses/:id', updateVehicleExpense);
router.delete('/expenses/:id', authorize('admin'), deleteVehicleExpense);

module.exports = router;
