const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    labourer: { type: mongoose.Schema.Types.ObjectId, ref: 'Labourer', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    date: { type: Date, required: true },
    status: { type: String, enum: ['Present', 'Absent', 'Half Day'], required: true },
    overtimeHours: { type: Number, default: 0, min: 0 },
    overtimePay: { type: Number, default: 0, min: 0 },
    wageEarned: { type: Number, default: 0, min: 0 },
    isSettled: { type: Boolean, default: false },
    salaryPaymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'LabourPayment', default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

attendanceSchema.index({ labourer: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
