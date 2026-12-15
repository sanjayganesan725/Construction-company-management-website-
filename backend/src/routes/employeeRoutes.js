const express = require('express');
const {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  recordEmployeeAdvance,
  payEmployeeSalary,
  getEmployeeSalaryHistory,
  deleteEmployeeSalaryRecord,
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', getEmployees);
router.post('/', createEmployee);
router.put('/:id', updateEmployee);
router.delete('/:id', authorize('admin'), deleteEmployee);

router.get('/salaries/list', getEmployeeSalaryHistory);
router.post('/salaries/advance', recordEmployeeAdvance);
router.post('/salaries/pay', payEmployeeSalary);
router.delete('/salaries/:id', authorize('admin'), deleteEmployeeSalaryRecord);

module.exports = router;
