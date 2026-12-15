const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../utils/constants');

const transactionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, index: true },
    type: { type: String, enum: ['INCOME', 'EXPENSE'], required: true, index: true },
    scope: { type: String, enum: ['PROJECT', 'COMPANY'], default: 'COMPANY', index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    category: { type: String, required: true, trim: true },
    subCategory: { type: String, trim: true, default: '' },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    partyName: { type: String, trim: true, default: '' }, // Paid to / Received from
    incomeType: { type: String, trim: true, default: '' },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    attachmentFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    attachmentName: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    sourceModule: {
      type: String,
      enum: [
        'DAILY',
        'PROJECT',
        'LABOUR',
        'VEHICLE',
        'MATERIAL',
        'EMPLOYEE',
        'COMPANY_EXPENSE',
        'INCOME',
      ],
      default: 'DAILY',
    },
    sourceId: { type: mongoose.Schema.Types.ObjectId, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
