const Project = require('../models/Project');
const Transaction = require('../models/Transaction');
const MaterialPurchase = require('../models/MaterialPurchase');
const { roundCurrency, subCurrency } = require('../utils/currency');

async function getProjects(_req, res, next) {
  try {
    const [projects, txAgg, unpaidAgg] = await Promise.all([
      Project.find().populate('customer', 'name phone').sort({ createdAt: -1 }).lean(),
      Transaction.aggregate([
        { $match: { scope: 'PROJECT', project: { $ne: null } } },
        { $group: { _id: { project: '$project', type: '$type' }, total: { $sum: '$amount' } } },
      ]),
      MaterialPurchase.aggregate([
        { $match: { balanceAmount: { $gt: 0 } } },
        { $group: { _id: '$project', total: { $sum: '$balanceAmount' } } },
      ]),
    ]);

    const financials = {};
    txAgg.forEach((r) => {
      const pid = String(r._id.project);
      if (!financials[pid]) financials[pid] = { income: 0, expenses: 0, unpaidBills: 0 };
      if (r._id.type === 'INCOME') financials[pid].income = roundCurrency(r.total);
      if (r._id.type === 'EXPENSE') financials[pid].expenses = roundCurrency(r.total);
    });
    unpaidAgg.forEach((r) => {
      const pid = String(r._id);
      if (!financials[pid]) financials[pid] = { income: 0, expenses: 0, unpaidBills: 0 };
      financials[pid].unpaidBills = roundCurrency(r.total);
    });

    const enriched = projects.map((p) => {
      const fin = financials[String(p._id)] || { income: 0, expenses: 0, unpaidBills: 0 };
      return {
        ...p,
        incomeReceived: fin.income,
        expensesPaid: fin.expenses,
        unpaidBills: fin.unpaidBills,
        profitOrLoss: subCurrency(fin.income, fin.expenses),
        customerBalance: Math.max(0, subCurrency(p.contractAmount, fin.income)),
      };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createProject(req, res, next) {
  try {
    const project = await Project.create(req.body);
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
}

async function getProjectFinancials(req, res, next) {
  try {
    const project = await Project.findById(req.params.id).lean();
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const [transactions, unpaidMaterials] = await Promise.all([
      Transaction.find({ project: project._id }).sort({ date: -1 }).lean(),
      MaterialPurchase.find({ project: project._id, balanceAmount: { $gt: 0 } }).lean(),
    ]);

    let incomeReceived = 0;
    let expensesPaid = 0;
    const categoryBreakdown = {};

    transactions.forEach((tx) => {
      if (tx.type === 'INCOME') {
        incomeReceived += tx.amount;
      } else {
        expensesPaid += tx.amount;
        categoryBreakdown[tx.category] = roundCurrency(
          (categoryBreakdown[tx.category] || 0) + tx.amount
        );
      }
    });

    incomeReceived = roundCurrency(incomeReceived);
    expensesPaid = roundCurrency(expensesPaid);
    const unpaidBills = roundCurrency(
      unpaidMaterials.reduce((s, m) => s + m.balanceAmount, 0)
    );

    res.json({
      project,
      incomeReceived,
      expensesPaid,
      unpaidBills,
      profitOrLoss: subCurrency(incomeReceived, expensesPaid),
      customerBalance: Math.max(0, subCurrency(project.contractAmount, incomeReceived)),
      budgetUtilizationPct:
        project.budgetAllocation > 0
          ? Math.round((expensesPaid / project.budgetAllocation) * 10000) / 100
          : 0,
      categoryBreakdown,
      transactions,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  getProjectFinancials,
};
