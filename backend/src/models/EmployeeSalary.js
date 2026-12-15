const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

const employeeSalarySchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    month: { type: String, required: true }, // Format: YYYY-MM
    type: { type: String, enum: ['ADVANCE', 'SALARY'], required: true },
    baseSalary: { type: Number, default: 0, min: 0 },
    advanceDeducted: { type: Number, default: 0, min: 0 },
    otherDeductions: { type: Number, default: 0, min: 0 },
    netPaid: { type: Number, required: true, min: 0 },
    isAdvanceSettled: { type: Boolean, default: false },
    settledBySalaryId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmployeeSalary', default: null },
    paymentDate: { type: Date, required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Bank Transfer' },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmployeeSalary', employeeSalarySchema);
