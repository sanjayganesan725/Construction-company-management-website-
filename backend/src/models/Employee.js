const mongoose = require('mongoose');
const { EMPLOYEE_ROLES } = require('../utils/constants');

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, enum: EMPLOYEE_ROLES, required: true },
    monthlySalary: { type: Number, required: true, min: 0 },
    joiningDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employee', employeeSchema);
