const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    vehicleNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    vehicleType: {
      type: String,
      enum: ['Lorry', 'Tipper', 'JCB', 'Tractor', 'Excavator', 'Other'],
      required: true,
    },
    ownerType: { type: String, enum: ['Company', 'Rented'], default: 'Company' },
    driverName: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
