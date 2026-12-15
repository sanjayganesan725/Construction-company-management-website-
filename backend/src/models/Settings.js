const mongoose = require('mongoose');
const { COMPANY_EXPENSE_CATEGORIES, LABOUR_CATEGORIES } = require('../utils/constants');

const defaultWages = {};
LABOUR_CATEGORIES.forEach((cat) => {
  defaultWages[cat] = cat === 'Mason' || cat === 'Carpenter' || cat === 'Electrician' || cat === 'Plumber' ? 900 : 650;
});

const settingsSchema = new mongoose.Schema(
  {
    companyName: { type: String, default: 'Construction Pro Manager', trim: true },
    logoFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    address: { type: String, default: '', trim: true },
    gstNumber: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    openingCashBalance: { type: Number, default: 0 },
    expenseCategories: { type: [String], default: COMPANY_EXPENSE_CATEGORIES },
    labourDefaultWages: { type: Map, of: Number, default: defaultWages },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
