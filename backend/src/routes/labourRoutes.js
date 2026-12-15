const express = require('express');
const {
  getLabourers,
  createLabourer,
  updateLabourer,
  deleteLabourer,
  markAttendance,
  getAttendance,
  recordAdvance,
  settleSalary,
  getLabourPayments,
  deleteLabourPayment,
} = require('../controllers/labourController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', getLabourers);
router.post('/', createLabourer);
router.put('/:id', updateLabourer);
router.delete('/:id', authorize('admin'), deleteLabourer);

router.get('/attendance/list', getAttendance);
router.post('/attendance', markAttendance);

router.get('/payments/list', getLabourPayments);
router.post('/payments/advance', recordAdvance);
router.post('/payments/settle', settleSalary);
router.delete('/payments/:id', authorize('admin'), deleteLabourPayment);

module.exports = router;
