const Transaction = require('../models/Transaction');
const Project = require('../models/Project');
const Labourer = require('../models/Labourer');
const Attendance = require('../models/Attendance');
const LabourPayment = require('../models/LabourPayment');
const MaterialPurchase = require('../models/MaterialPurchase');
const Settings = require('../models/Settings');
const { roundCurrency, addCurrency, subCurrency } = require('../utils/currency');
const { startOfDay, endOfDay, startOfWeek, startOfMonth } = require('../utils/date');

async function getDashboardSummary(_req, res, next) {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const weekStart = startOfWeek(now);
    const monthStart = startOfMonth(now);

    const [
      settings,
      totalsAgg,
      todayAgg,
      weekAgg,
      monthAgg,
      activeProjectsCount,
      totalLabourersCount,
      unpaidMaterialsAgg,
      unsettledWagesAgg,
      unsettledAdvancesAgg,
      projects,
      projectTxAgg,
      monthlyAgg,
      recentTransactions,
    ] = await Promise.all([
      Settings.findOne(),
      Transaction.aggregate([
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { type: 'EXPENSE', date: { $gte: todayStart, $lte: todayEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { type: 'EXPENSE', date: { $gte: weekStart, $lte: todayEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { type: 'EXPENSE', date: { $gte: monthStart, $lte: todayEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Project.countDocuments({ status: 'Active' }),
      Labourer.countDocuments({ isActive: true }),
      MaterialPurchase.aggregate([
        { $match: { balanceAmount: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: '$balanceAmount' } } },
      ]),
      Attendance.aggregate([
        { $match: { isSettled: false } },
        { $group: { _id: null, total: { $sum: '$wageEarned' } } },
      ]),
      LabourPayment.aggregate([
        { $match: { type: 'ADVANCE', isAdvanceSettled: false } },
        { $group: { _id: null, total: { $sum: '$netPaid' } } },
      ]),
      Project.find().select('name contractAmount status').lean(),
      Transaction.aggregate([
        { $match: { scope: 'PROJECT', project: { $ne: null } } },
        {
          $group: {
            _id: { project: '$project', type: '$type' },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Transaction.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Transaction.find()
        .populate('project', 'name')
        .sort({ date: -1, createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    let totalCompanyIncome = 0;
    let totalCompanyExpenses = 0;
    totalsAgg.forEach((row) => {
      if (row._id === 'INCOME') totalCompanyIncome = roundCurrency(row.total);
      if (row._id === 'EXPENSE') totalCompanyExpenses = roundCurrency(row.total);
    });

    const todayExpenses = roundCurrency(todayAgg[0]?.total || 0);
    const weeklyExpenses = roundCurrency(weekAgg[0]?.total || 0);
    const monthlyExpenses = roundCurrency(monthAgg[0]?.total || 0);

    const openingBalance = roundCurrency(settings?.openingCashBalance || 0);
    const availableCashBalance = subCurrency(
      addCurrency(openingBalance, totalCompanyIncome),
      totalCompanyExpenses
    );

    const unpaidMaterialBills = roundCurrency(unpaidMaterialsAgg[0]?.total || 0);
    const earnedUnsettled = roundCurrency(unsettledWagesAgg[0]?.total || 0);
    const advancesUnsettled = roundCurrency(unsettledAdvancesAgg[0]?.total || 0);
    const unpaidLabourWages = Math.max(0, subCurrency(earnedUnsettled, advancesUnsettled));

    // Project-wise income, expenses, and customer outstanding
    const projectMap = {};
    projects.forEach((p) => {
      projectMap[String(p._id)] = {
        projectId: p._id,
        projectName: p.name,
        contractAmount: roundCurrency(p.contractAmount),
        income: 0,
        expenses: 0,
      };
    });

    projectTxAgg.forEach((row) => {
      const pid = String(row._id.project);
      if (!projectMap[pid]) return;
      if (row._id.type === 'INCOME') projectMap[pid].income = roundCurrency(row.total);
      if (row._id.type === 'EXPENSE') projectMap[pid].expenses = roundCurrency(row.total);
    });

    let customerOutstanding = 0;
    const projectWiseChart = Object.values(projectMap).map((p) => {
      const outstanding = Math.max(0, subCurrency(p.contractAmount, p.income));
      customerOutstanding = addCurrency(customerOutstanding, outstanding);
      return {
        ...p,
        profit: subCurrency(p.income, p.expenses),
        customerOutstanding: outstanding,
      };
    });

    const totalOutstandingPayables = addCurrency(unpaidMaterialBills, unpaidLabourWages);
    const totalOutstandingPayments = addCurrency(customerOutstanding, totalOutstandingPayables);

    // Monthly PnL series
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyMap = {};
    monthlyAgg.forEach((row) => {
      const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      if (!monthlyMap[key]) {
        monthlyMap[key] = {
          key,
          month: `${monthNames[row._id.month - 1]} ${row._id.year}`,
          income: 0,
          expenses: 0,
        };
      }
      if (row._id.type === 'INCOME') monthlyMap[key].income = roundCurrency(row.total);
      if (row._id.type === 'EXPENSE') monthlyMap[key].expenses = roundCurrency(row.total);
    });

    const monthlyPnL = Object.values(monthlyMap)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-12)
      .map((m) => ({
        month: m.month,
        income: m.income,
        expenses: m.expenses,
        profit: subCurrency(m.income, m.expenses),
      }));

    res.json({
      totalCompanyIncome,
      totalCompanyExpenses,
      netProfit: subCurrency(totalCompanyIncome, totalCompanyExpenses),
      todayExpenses,
      weeklyExpenses,
      monthlyExpenses,
      availableCashBalance,
      totalOutstandingPayments,
      customerOutstanding,
      totalOutstandingPayables,
      unpaidMaterialBills,
      unpaidLabourWages,
      totalActiveProjects: activeProjectsCount,
      totalLabourers: totalLabourersCount,
      monthlyPnL,
      projectWiseChart,
      recentTransactions,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardSummary };
