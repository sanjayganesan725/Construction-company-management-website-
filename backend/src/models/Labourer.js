const mongoose = require('mongoose');
const { LABOUR_CATEGORIES } = require('../utils/constants');

const labourerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    category: { type: String, enum: LABOUR_CATEGORIES, required: true },
    dailyWage: { type: Number, required: true, min: 0 },
    overtimeHourlyRate: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Labourer', labourerSchema);
