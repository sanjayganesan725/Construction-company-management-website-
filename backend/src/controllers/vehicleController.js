const Vehicle = require('../models/Vehicle');
const VehicleExpense = require('../models/VehicleExpense');
const Transaction = require('../models/Transaction');
const { roundCurrency } = require('../utils/currency');
const { startOfDay, endOfDay } = require('../utils/date');

async function getVehicles(_req, res, next) {
  try {
    const [vehicles, expenses] = await Promise.all([
      Vehicle.find().sort({ vehicleNumber: 1 }).lean(),
      VehicleExpense.find().lean(),
    ]);

    const enriched = vehicles.map((v) => {
      const totalExpense = roundCurrency(
        expenses
          .filter((e) => String(e.vehicle) === String(v._id) || e.vehicleNumber === v.vehicleNumber)
          .reduce((s, e) => s + e.amount, 0)
      );
      return { ...v, totalExpense };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.create(req.body);
    res.status(201).json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    res.json(vehicle);
  } catch (err) {
    next(err);
  }
}

async function deleteVehicle(req, res, next) {
  try {
    const deleted = await Vehicle.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Vehicle not found' });
    res.json({ message: 'Vehicle deleted' });
  } catch (err) {
    next(err);
  }
}

async function getVehicleExpenses(req, res, next) {
  try {
    const filter = {};
    if (req.query.project) filter.project = req.query.project;
    if (req.query.vehicleNumber) filter.vehicleNumber = req.query.vehicleNumber.toUpperCase();
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = startOfDay(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = endOfDay(req.query.endDate);
    }

    const expenses = await VehicleExpense.find(filter)
      .populate('project', 'name')
      .sort({ date: -1 })
      .lean();
    res.json(expenses);
  } catch (err) {
    next(err);
  }
}

async function createVehicleExpense(req, res, next) {
  try {
    const amount = roundCurrency(req.body.amount);
    const scope = req.body.project ? 'PROJECT' : req.body.scope || 'COMPANY';

    const expense = await VehicleExpense.create({
      ...req.body,
      amount,
      scope,
      project: req.body.project || null,
    });

    const tx = await Transaction.create({
      date: expense.date,
      type: 'EXPENSE',
      scope,
      project: expense.project,
      category: 'Vehicle & Lorry',
      subCategory: expense.expenseType,
      description: `${expense.vehicleNumber} (${expense.vehicleType}) - ${expense.expenseType}`,
      amount,
      paymentMethod: expense.paymentMethod || 'Cash',
      partyName: expense.vehicleNumber,
      notes: expense.notes || '',
      sourceModule: 'VEHICLE',
      sourceId: expense._id,
      createdBy: req.user._id,
    });

    expense.transactionId = tx._id;
    await expense.save();

    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
}

async function updateVehicleExpense(req, res, next) {
  try {
    const expense = await VehicleExpense.findById(req.params.id);
    if (!expense) return res.status(404).json({ message: 'Vehicle expense not found' });

    const amount = roundCurrency(req.body.amount ?? expense.amount);
    const scope = req.body.project ? 'PROJECT' : req.body.scope || expense.scope;

    Object.assign(expense, {
      ...req.body,
      amount,
      scope,
      project: req.body.project || null,
    });
    await expense.save();

    if (expense.transactionId) {
      await Transaction.findByIdAndUpdate(expense.transactionId, {
        date: expense.date,
        scope,
        project: expense.project,
        subCategory: expense.expenseType,
        description: `${expense.vehicleNumber} (${expense.vehicleType}) - ${expense.expenseType}`,
        amount,
        paymentMethod: expense.paymentMethod,
        partyName: expense.vehicleNumber,
        notes: expense.notes || '',
      });
    }

    res.json(expense);
  } catch (err) {
    next(err);
  }
}

async function deleteVehicleExpense(req, res, next) {
  try {
    const expense = await VehicleExpense.findById(req.params.id);
    if (!expense) return res.status(404).json({ message: 'Vehicle expense not found' });

    if (expense.transactionId) {
      await Transaction.findByIdAndDelete(expense.transactionId);
    }
    await expense.deleteOne();
    res.json({ message: 'Vehicle expense deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
  getVehicleExpenses,
  createVehicleExpense,
  updateVehicleExpense,
  deleteVehicleExpense,
};
