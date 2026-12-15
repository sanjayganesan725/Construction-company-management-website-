const Transaction = require('../models/Transaction');
const Project = require('../models/Project');
const LabourPayment = require('../models/LabourPayment');
const VehicleExpense = require('../models/VehicleExpense');
const MaterialPurchase = require('../models/MaterialPurchase');
const Supplier = require('../models/Supplier');
const Customer = require('../models/Customer');
const { roundCurrency, subCurrency } = require('../utils/currency');
const { startOfDay, endOfDay, startOfWeek, startOfMonth, startOfYear } = require('../utils/date');

async function getReport(req, res, next) {
  try {
    const { type } = req.params;
    const now = new Date();
    let startDate = req.query.startDate ? startOfDay(req.query.startDate) : null;
    let endDate = req.query.endDate ? endOfDay(req.query.endDate) : endOfDay(now);

    if (!startDate) {
      if (type === 'daily') startDate = startOfDay(now);
      else if (type === 'weekly') startDate = startOfWeek(now);
      else if (type === 'monthly') startDate = startOfMonth(now);
      else if (type === 'annual') startDate = startOfYear(now);
    }

    const dateFilter = startDate ? { $gte: startDate, $lte: endDate } : undefined;
    const projectFilter = req.query.project ? { project: req.query.project } : {};

    switch (type) {
      case 'daily':
      case 'weekly':
      case 'monthly': {
        const rows = await Transaction.find({
          type: 'EXPENSE',
          ...(dateFilter ? { date: dateFilter } : {}),
          ...projectFilter,
        })
          .populate('project', 'name')
          .sort({ date: -1 })
          .lean();
        const total = roundCurrency(rows.reduce((s, r) => s + r.amount, 0));
        return res.json({ type, startDate, endDate, total, rows });
      }

      case 'annual': {
        const rows = await Transaction.find({
          ...(dateFilter ? { date: dateFilter } : {}),
          ...projectFilter,
        })
          .populate('project', 'name')
          .sort({ date: -1 })
          .lean();
        const totalIncome = roundCurrency(
          rows.filter((r) => r.type === 'INCOME').reduce((s, r) => s + r.amount, 0)
        );
        const totalExpenses = roundCurrency(
          rows.filter((r) => r.type === 'EXPENSE').reduce((s, r) => s + r.amount, 0)
        );
        return res.json({
          type,
          startDate,
          endDate,
          totalIncome,
          totalExpenses,
          netProfit: subCurrency(totalIncome, totalExpenses),
          rows,
        });
      }

      case 'labour': {
        const rows = await LabourPayment.find({
          ...(dateFilter ? { date: dateFilter } : {}),
          ...projectFilter,
        })
          .populate('labourer', 'name category phone')
          .populate('project', 'name')
          .sort({ date: -1 })
          .lean();
        const totalPaid = roundCurrency(rows.reduce((s, r) => s + r.netPaid, 0));
        return res.json({ type, startDate, endDate, totalPaid, rows });
      }

      case 'vehicle': {
        const rows = await VehicleExpense.find({
          ...(dateFilter ? { date: dateFilter } : {}),
          ...projectFilter,
        })
          .populate('project', 'name')
          .sort({ date: -1 })
          .lean();
        const total = roundCurrency(rows.reduce((s, r) => s + r.amount, 0));
        return res.json({ type, startDate, endDate, total, rows });
      }

      case 'material': {
        const rows = await MaterialPurchase.find({
          ...(dateFilter ? { date: dateFilter } : {}),
          ...projectFilter,
        })
          .populate('project', 'name')
          .sort({ date: -1 })
          .lean();
        const totalAmount = roundCurrency(rows.reduce((s, r) => s + r.totalAmount, 0));
        const totalPaid = roundCurrency(rows.reduce((s, r) => s + r.paidAmount, 0));
        const totalBalance = roundCurrency(rows.reduce((s, r) => s + r.balanceAmount, 0));
        return res.json({ type, startDate, endDate, totalAmount, totalPaid, totalBalance, rows });
      }

      case 'project-pnl': {
        const [projects, txs] = await Promise.all([
          Project.find().lean(),
          Transaction.find({ scope: 'PROJECT', project: { $ne: null } }).lean(),
        ]);
        const rows = projects.map((p) => {
          const pTxs = txs.filter((t) => String(t.project) === String(p._id));
          const income = roundCurrency(
            pTxs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0)
          );
          const expenses = roundCurrency(
            pTxs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0)
          );
          return {
            _id: p._id,
            name: p.name,
            location: p.location,
            status: p.status,
            contractAmount: p.contractAmount,
            income,
            expenses,
            profitOrLoss: subCurrency(income, expenses),
          };
        });
        return res.json({ type, rows });
      }

      case 'supplier': {
        const [suppliers, materials] = await Promise.all([
          Supplier.find().lean(),
          MaterialPurchase.find().lean(),
        ]);
        const rows = suppliers.map((s) => {
          const list = materials.filter(
            (m) => String(m.supplier) === String(s._id) || m.supplierName === s.name
          );
          const totalPurchased = roundCurrency(list.reduce((sum, m) => sum + m.totalAmount, 0));
          const totalPaid = roundCurrency(list.reduce((sum, m) => sum + m.paidAmount, 0));
          const balanceDue = roundCurrency(list.reduce((sum, m) => sum + m.balanceAmount, 0));
          return { ...s, totalPurchased, totalPaid, balanceDue };
        });
        return res.json({ type, rows });
      }

      case 'customer': {
        const [customers, projects, incomeTx] = await Promise.all([
          Customer.find().lean(),
          Project.find().lean(),
          Transaction.find({ type: 'INCOME' }).lean(),
        ]);
        const rows = customers.map((c) => {
          const custProjs = projects.filter(
            (p) => String(p.customer) === String(c._id) || p.customerName === c.name
          );
          const totalContract = roundCurrency(
            custProjs.reduce((sum, p) => sum + p.contractAmount, 0)
          );
          const pids = new Set(custProjs.map((p) => String(p._id)));
          const totalPaid = roundCurrency(
            incomeTx
              .filter(
                (t) =>
                  String(t.customer) === String(c._id) ||
                  (t.project && pids.has(String(t.project)))
              )
              .reduce((sum, t) => sum + t.amount, 0)
          );
          return {
            ...c,
            totalContract,
            totalPaid,
            outstandingBalance: Math.max(0, subCurrency(totalContract, totalPaid)),
          };
        });
        return res.json({ type, rows });
      }

      default:
        return res.status(400).json({ message: 'Unknown report type' });
    }
  } catch (err) {
    next(err);
  }
}

module.exports = { getReport };
