const Settings = require('../models/Settings');
const Project = require('../models/Project');
const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Labourer = require('../models/Labourer');
const Attendance = require('../models/Attendance');
const LabourPayment = require('../models/LabourPayment');
const Vehicle = require('../models/Vehicle');
const VehicleExpense = require('../models/VehicleExpense');
const MaterialPurchase = require('../models/MaterialPurchase');
const Employee = require('../models/Employee');
const EmployeeSalary = require('../models/EmployeeSalary');
const Transaction = require('../models/Transaction');
const { saveBufferToGridFS, deleteGridFSFile } = require('../middleware/upload');

async function getSettings(_req, res, next) {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json(settings);
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings();

    if (req.file) {
      if (settings.logoFileId) await deleteGridFSFile(settings.logoFileId);
      settings.logoFileId = await saveBufferToGridFS(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
    }

    const fields = ['companyName', 'address', 'gstNumber', 'phone', 'email', 'openingCashBalance'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) settings[f] = req.body[f];
    });

    if (req.body.expenseCategories) {
      settings.expenseCategories = Array.isArray(req.body.expenseCategories)
        ? req.body.expenseCategories
        : JSON.parse(req.body.expenseCategories);
    }
    if (req.body.labourDefaultWages) {
      settings.labourDefaultWages =
        typeof req.body.labourDefaultWages === 'string'
          ? JSON.parse(req.body.labourDefaultWages)
          : req.body.labourDefaultWages;
    }

    await settings.save();
    res.json(settings);
  } catch (err) {
    next(err);
  }
}

async function exportBackup(_req, res, next) {
  try {
    const data = {
      exportedAt: new Date().toISOString(),
      settings: await Settings.find().lean(),
      customers: await Customer.find().lean(),
      suppliers: await Supplier.find().lean(),
      projects: await Project.find().lean(),
      labourers: await Labourer.find().lean(),
      attendance: await Attendance.find().lean(),
      labourPayments: await LabourPayment.find().lean(),
      vehicles: await Vehicle.find().lean(),
      vehicleExpenses: await VehicleExpense.find().lean(),
      materialPurchases: await MaterialPurchase.find().lean(),
      employees: await Employee.find().lean(),
      employeeSalaries: await EmployeeSalary.find().lean(),
      transactions: await Transaction.find().lean(),
    };
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function restoreBackup(req, res, next) {
  try {
    const data = req.body;
    if (!data || !data.exportedAt) {
      return res.status(400).json({ message: 'Invalid backup JSON payload' });
    }

    const collections = [
      [Settings, data.settings],
      [Customer, data.customers],
      [Supplier, data.suppliers],
      [Project, data.projects],
      [Labourer, data.labourers],
      [Attendance, data.attendance],
      [LabourPayment, data.labourPayments],
      [Vehicle, data.vehicles],
      [VehicleExpense, data.vehicleExpenses],
      [MaterialPurchase, data.materialPurchases],
      [Employee, data.employees],
      [EmployeeSalary, data.employeeSalaries],
      [Transaction, data.transactions],
    ];

    for (const [Model, rows] of collections) {
      if (Array.isArray(rows)) {
        await Model.deleteMany({});
        if (rows.length > 0) await Model.insertMany(rows);
      }
    }

    res.json({ message: 'Database backup restored successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettings, updateSettings, exportBackup, restoreBackup };
