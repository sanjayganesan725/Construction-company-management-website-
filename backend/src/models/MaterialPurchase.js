const mongoose = require('mongoose');
const { MATERIAL_CATEGORIES, PAYMENT_METHODS } = require('../utils/constants');

const materialPurchaseSchema = new mongoose.Schema(
  {
    materialCategory: { type: String, enum: MATERIAL_CATEGORIES, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    rate: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balanceAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: { type: String, enum: ['PAID', 'PARTIAL', 'UNPAID'], default: 'PAID' },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplierName: { type: String, required: true, trim: true },
    invoiceNumber: { type: String, trim: true, default: '' },
    date: { type: Date, required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    transactionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }],
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaterialPurchase', materialPurchaseSchema);
