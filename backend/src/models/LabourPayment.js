const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

const labourPaymentSchema = new mongoose.Schema(
  {
    labourer: { type: mongoose.Schema.Types.ObjectId, ref: 'Labourer', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    type: { type: String, enum: ['ADVANCE', 'SALARY'], required: true },
    date: { type: Date, required: true },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    grossWage: { type: Number, default: 0, min: 0 },
    overtimeTotal: { type: Number, default: 0, min: 0 },
    advanceDeducted: { type: Number, default: 0, min: 0 },
    netPaid: { type: Number, required: true, min: 0 },
    isAdvanceSettled: { type: Boolean, default: false },
    settledByPaymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'LabourPayment', default: null },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LabourPayment', labourPaymentSchema);
