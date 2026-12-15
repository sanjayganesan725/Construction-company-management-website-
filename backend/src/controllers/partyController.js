const Customer = require('../models/Customer');
const Supplier = require('../models/Supplier');
const Project = require('../models/Project');
const Transaction = require('../models/Transaction');
const MaterialPurchase = require('../models/MaterialPurchase');
const { roundCurrency, subCurrency } = require('../utils/currency');

async function getCustomers(_req, res, next) {
  try {
    const [customers, projects, incomeTx] = await Promise.all([
      Customer.find().sort({ name: 1 }).lean(),
      Project.find().lean(),
      Transaction.find({ type: 'INCOME' }).lean(),
    ]);

    const enriched = customers.map((c) => {
      const custProjects = projects.filter(
        (p) => String(p.customer) === String(c._id) || p.customerName === c.name
      );
      const totalContract = roundCurrency(
        custProjects.reduce((sum, p) => sum + (p.contractAmount || 0), 0)
      );
      const projectIds = new Set(custProjects.map((p) => String(p._id)));
      const totalPaid = roundCurrency(
        incomeTx
          .filter(
            (tx) =>
              String(tx.customer) === String(c._id) ||
              (tx.project && projectIds.has(String(tx.project)))
          )
          .reduce((sum, tx) => sum + tx.amount, 0)
      );
      return {
        ...c,
        totalContract,
        totalPaid,
        outstandingBalance: Math.max(0, subCurrency(totalContract, totalPaid)),
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createCustomer(req, res, next) {
  try {
    const customer = await Customer.create(req.body);
    res.status(201).json(customer);
  } catch (err) {
    next(err);
  }
}

async function updateCustomer(req, res, next) {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    next(err);
  }
}

async function deleteCustomer(req, res, next) {
  try {
    const deleted = await Customer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Customer not found' });
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
}

async function getSuppliers(_req, res, next) {
  try {
    const [suppliers, materials] = await Promise.all([
      Supplier.find().sort({ name: 1 }).lean(),
      MaterialPurchase.find().lean(),
    ]);

    const enriched = suppliers.map((s) => {
      const supMats = materials.filter(
        (m) => String(m.supplier) === String(s._id) || m.supplierName === s.name
      );
      const totalPurchased = roundCurrency(supMats.reduce((sum, m) => sum + m.totalAmount, 0));
      const totalPaid = roundCurrency(supMats.reduce((sum, m) => sum + m.paidAmount, 0));
      const balanceDue = roundCurrency(supMats.reduce((sum, m) => sum + m.balanceAmount, 0));
      return {
        ...s,
        totalPurchased,
        totalPaid,
        balanceDue,
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createSupplier(req, res, next) {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json(supplier);
  } catch (err) {
    next(err);
  }
}

async function updateSupplier(req, res, next) {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    res.json(supplier);
  } catch (err) {
    next(err);
  }
}

async function deleteSupplier(req, res, next) {
  try {
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
