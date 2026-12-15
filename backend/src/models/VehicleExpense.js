const mongoose = require('mongoose');
const { VEHICLE_EXPENSE_TYPES, PAYMENT_METHODS } = require('../utils/constants');

const vehicleExpenseSchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true },
    vehicleType: { type: String, required: true, trim: true },
    expenseType: { type: String, enum: VEHICLE_EXPENSE_TYPES, required: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true, min: 0 },
    scope: { type: String, enum: ['PROJECT', 'COMPANY'], default: 'PROJECT' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VehicleExpense', vehicleExpenseSchema);
