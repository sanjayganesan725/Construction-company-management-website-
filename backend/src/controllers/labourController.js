const Labourer = require('../models/Labourer');
const Attendance = require('../models/Attendance');
const LabourPayment = require('../models/LabourPayment');
const Transaction = require('../models/Transaction');
const { roundCurrency, addCurrency, subCurrency, mulCurrency } = require('../utils/currency');
const { startOfDay, endOfDay } = require('../utils/date');

async function getLabourers(_req, res, next) {
  try {
    const [labourers, unsettledAtt, unsettledAdv, payments] = await Promise.all([
      Labourer.find().sort({ name: 1 }).lean(),
      Attendance.find({ isSettled: false }).lean(),
      LabourPayment.find({ type: 'ADVANCE', isAdvanceSettled: false }).lean(),
      LabourPayment.find().sort({ date: -1 }).lean(),
    ]);

    const enriched = labourers.map((l) => {
      const lid = String(l._id);
      const earnedUnsettled = roundCurrency(
        unsettledAtt
          .filter((a) => String(a.labourer) === lid)
          .reduce((s, a) => s + a.wageEarned, 0)
      );
      const advanceUnsettled = roundCurrency(
        unsettledAdv
          .filter((a) => String(a.labourer) === lid)
          .reduce((s, a) => s + a.netPaid, 0)
      );
      const balancePayable = subCurrency(earnedUnsettled, advanceUnsettled);
      const totalPaidEver = roundCurrency(
        payments
          .filter((p) => String(p.labourer) === lid)
          .reduce((s, p) => s + p.netPaid, 0)
      );
      return {
        ...l,
        earnedUnsettled,
        advanceUnsettled,
        balancePayable,
        totalPaidEver,
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createLabourer(req, res, next) {
  try {
    const labourer = await Labourer.create(req.body);
    res.status(201).json(labourer);
  } catch (err) {
    next(err);
  }
}

async function updateLabourer(req, res, next) {
  try {
    const labourer = await Labourer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!labourer) return res.status(404).json({ message: 'Labourer not found' });
    res.json(labourer);
  } catch (err) {
    next(err);
  }
}

async function deleteLabourer(req, res, next) {
  try {
    const deleted = await Labourer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Labourer not found' });
    res.json({ message: 'Labourer deleted' });
  } catch (err) {
    next(err);
  }
}

function computeWage(labourer, status, overtimeHours = 0) {
  const dailyWage = Number(labourer.dailyWage || 0);
  const otRate = Number(labourer.overtimeHourlyRate || Math.round((dailyWage / 8) * 100) / 100);
  const otPay = status === 'Absent' ? 0 : mulCurrency(otRate, overtimeHours);

  let base = 0;
  if (status === 'Present') base = dailyWage;
  else if (status === 'Half Day') base = roundCurrency(dailyWage / 2);

  return {
    overtimePay: otPay,
    wageEarned: addCurrency(base, otPay),
  };
}

async function markAttendance(req, res, next) {
  try {
    const records = Array.isArray(req.body.records) ? req.body.records : [req.body];
    const results = [];

    for (const item of records) {
      const labourer = await Labourer.findById(item.labourer);
      if (!labourer) continue;

      const dayStart = startOfDay(item.date);
      const existing = await Attendance.findOne({ labourer: labourer._id, date: dayStart });
      if (existing && existing.isSettled) {
        return res.status(400).json({
          message: `Attendance for ${labourer.name} on this date is already settled in a salary payout`,
        });
      }

      const { overtimePay, wageEarned } = computeWage(
        labourer,
        item.status,
        Number(item.overtimeHours || 0)
      );

      const saved = await Attendance.findOneAndUpdate(
        { labourer: labourer._id, date: dayStart },
        {
          labourer: labourer._id,
          project: item.project,
          date: dayStart,
          status: item.status,
          overtimeHours: Number(item.overtimeHours || 0),
          overtimePay,
          wageEarned,
          notes: item.notes || '',
        },
        { upsert: true, new: true, runValidators: true }
      );
      results.push(saved);
    }

    res.status(201).json(results);
  } catch (err) {
    next(err);
  }
}

async function getAttendance(req, res, next) {
  try {
    const filter = {};
    if (req.query.labourer) filter.labourer = req.query.labourer;
    if (req.query.project) filter.project = req.query.project;
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = startOfDay(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = endOfDay(req.query.endDate);
    }

    const list = await Attendance.find(filter)
      .populate('labourer', 'name category dailyWage')
      .populate('project', 'name')
      .sort({ date: -1 })
      .lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
}

async function recordAdvance(req, res, next) {
  try {
    const { labourer: labourerId, project, date, amount, paymentMethod, notes } = req.body;
    const labourer = await Labourer.findById(labourerId);
    if (!labourer) return res.status(404).json({ message: 'Labourer not found' });

    const paidAmt = roundCurrency(amount);
    if (paidAmt <= 0) return res.status(400).json({ message: 'Amount must be greater than 0' });

    const payment = await LabourPayment.create({
      labourer: labourer._id,
      project: project || null,
      type: 'ADVANCE',
      date: new Date(date || Date.now()),
      netPaid: paidAmt,
      paymentMethod: paymentMethod || 'Cash',
      notes: notes || '',
    });

    const tx = await Transaction.create({
      date: payment.date,
      type: 'EXPENSE',
      scope: project ? 'PROJECT' : 'COMPANY',
      project: project || null,
      category: 'Labour Advance',
      subCategory: labourer.category,
      description: `Advance paid to ${labourer.name} (${labourer.category})`,
      amount: paidAmt,
      paymentMethod: payment.paymentMethod,
      partyName: labourer.name,
      notes: notes || '',
      sourceModule: 'LABOUR',
      sourceId: payment._id,
      createdBy: req.user._id,
    });

    payment.transactionId = tx._id;
    await payment.save();

    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
}

async function settleSalary(req, res, next) {
  try {
    const { labourer: labourerId, project, date, periodEnd, paymentMethod, notes } = req.body;
    const labourer = await Labourer.findById(labourerId);
    if (!labourer) return res.status(404).json({ message: 'Labourer not found' });

    const attFilter = { labourer: labourer._id, isSettled: false };
    if (periodEnd) attFilter.date = { $lte: endOfDay(periodEnd) };

    const unsettledAttendance = await Attendance.find(attFilter).sort({ date: 1 });
    if (unsettledAttendance.length === 0) {
      return res.status(400).json({ message: 'No unsettled attendance records to pay' });
    }

    const unsettledAdvances = await LabourPayment.find({
      labourer: labourer._id,
      type: 'ADVANCE',
      isAdvanceSettled: false,
    });

    const grossWage = roundCurrency(
      unsettledAttendance.reduce((sum, a) => sum + a.wageEarned, 0)
    );
    const overtimeTotal = roundCurrency(
      unsettledAttendance.reduce((sum, a) => sum + a.overtimePay, 0)
    );
    const totalAdvance = roundCurrency(
      unsettledAdvances.reduce((sum, a) => sum + a.netPaid, 0)
    );

    const advanceDeducted = Math.min(totalAdvance, grossWage);
    const netPaid = Math.max(0, subCurrency(grossWage, advanceDeducted));

    const periodStart = unsettledAttendance[0].date;
    const actualPeriodEnd = unsettledAttendance[unsettledAttendance.length - 1].date;
    const payDate = new Date(date || Date.now());
    const targetProject = project || unsettledAttendance[unsettledAttendance.length - 1].project;

    const salaryPayment = await LabourPayment.create({
      labourer: labourer._id,
      project: targetProject || null,
      type: 'SALARY',
      date: payDate,
      periodStart,
      periodEnd: actualPeriodEnd,
      grossWage,
      overtimeTotal,
      advanceDeducted,
      netPaid,
      paymentMethod: paymentMethod || 'Cash',
      notes: notes || '',
    });

    // Mark attendance settled so salary can never be calculated twice
    await Attendance.updateMany(
      { _id: { $in: unsettledAttendance.map((a) => a._id) } },
      { $set: { isSettled: true, salaryPaymentId: salaryPayment._id } }
    );

    // Mark advances settled (if excess advance remains, carry forward remainder)
    if (unsettledAdvances.length > 0) {
      await LabourPayment.updateMany(
        { _id: { $in: unsettledAdvances.map((a) => a._id) } },
        { $set: { isAdvanceSettled: true, settledByPaymentId: salaryPayment._id } }
      );
      const excessAdvance = subCurrency(totalAdvance, advanceDeducted);
      if (excessAdvance > 0) {
        await LabourPayment.create({
          labourer: labourer._id,
          project: targetProject || null,
          type: 'ADVANCE',
          date: payDate,
          netPaid: excessAdvance,
          paymentMethod: paymentMethod || 'Cash',
          notes: 'Carried forward excess advance balance',
        });
      }
    }

    // Record cash transaction only for netPaid (advances were already recorded when paid)
    if (netPaid > 0) {
      const tx = await Transaction.create({
        date: payDate,
        type: 'EXPENSE',
        scope: targetProject ? 'PROJECT' : 'COMPANY',
        project: targetProject || null,
        category: 'Labour Salary',
        subCategory: labourer.category,
        description: `Salary settled for ${labourer.name} (Gross ₹${grossWage} - Adv ₹${advanceDeducted})`,
        amount: netPaid,
        paymentMethod: salaryPayment.paymentMethod,
        partyName: labourer.name,
        notes: notes || '',
        sourceModule: 'LABOUR',
        sourceId: salaryPayment._id,
        createdBy: req.user._id,
      });
      salaryPayment.transactionId = tx._id;
      await salaryPayment.save();
    }

    res.status(201).json(salaryPayment);
  } catch (err) {
    next(err);
  }
}

async function getLabourPayments(req, res, next) {
  try {
    const filter = {};
    if (req.query.labourer) filter.labourer = req.query.labourer;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = startOfDay(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = endOfDay(req.query.endDate);
    }
    const payments = await LabourPayment.find(filter)
      .populate('labourer', 'name category phone')
      .populate('project', 'name')
      .sort({ date: -1 })
      .lean();
    res.json(payments);
  } catch (err) {
    next(err);
  }
}

async function deleteLabourPayment(req, res, next) {
  try {
    const payment = await LabourPayment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });

    if (payment.type === 'SALARY') {
      await Attendance.updateMany(
        { salaryPaymentId: payment._id },
        { $set: { isSettled: false, salaryPaymentId: null } }
      );
      await LabourPayment.updateMany(
        { settledByPaymentId: payment._id },
        { $set: { isAdvanceSettled: false, settledByPaymentId: null } }
      );
    }

    if (payment.transactionId) {
      await Transaction.findByIdAndDelete(payment.transactionId);
    }
    await payment.deleteOne();
    res.json({ message: 'Labour payment deleted and ledger reverted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getLabourers,
  createLabourer,
  updateLabourer,
  deleteLabourer,
  markAttendance,
  getAttendance,
  recordAdvance,
  settleSalary,
  getLabourPayments,
  deleteLabourPayment,
};
