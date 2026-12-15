const Transaction = require('../models/Transaction');
const Settings = require('../models/Settings');
const { saveBufferToGridFS, deleteGridFSFile } = require('../middleware/upload');
const { roundCurrency, addCurrency, subCurrency } = require('../utils/currency');
const { startOfDay, endOfDay, startOfWeek, startOfMonth } = require('../utils/date');

async function getTransactions(req, res, next) {
  try {
    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.scope) filter.scope = req.query.scope;
    if (req.query.project) filter.project = req.query.project;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.sourceModule) filter.sourceModule = req.query.sourceModule;
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = startOfDay(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = endOfDay(req.query.endDate);
    }

    const [transactions, settings] = await Promise.all([
      Transaction.find(filter)
        .populate('project', 'name')
        .populate('customer', 'name phone')
        .sort({ date: -1, createdAt: -1 })
        .lean(),
      Settings.findOne().lean(),
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    transactions.forEach((tx) => {
      if (tx.type === 'INCOME') totalIncome = addCurrency(totalIncome, tx.amount);
      else totalExpenses = addCurrency(totalExpenses, tx.amount);
    });

    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = startOfWeek(now);
    const monthStart = startOfMonth(now);

    const todayExpenses = roundCurrency(
      transactions
        .filter((t) => t.type === 'EXPENSE' && new Date(t.date) >= todayStart)
        .reduce((s, t) => s + t.amount, 0)
    );
    const weeklyExpenses = roundCurrency(
      transactions
        .filter((t) => t.type === 'EXPENSE' && new Date(t.date) >= weekStart)
        .reduce((s, t) => s + t.amount, 0)
    );
    const monthlyExpenses = roundCurrency(
      transactions
        .filter((t) => t.type === 'EXPENSE' && new Date(t.date) >= monthStart)
        .reduce((s, t) => s + t.amount, 0)
    );

    const opening = roundCurrency(settings?.openingCashBalance || 0);
    const closingBalance = subCurrency(addCurrency(opening, totalIncome), totalExpenses);

    res.json({
      transactions,
      summary: {
        totalIncome,
        totalExpenses,
        todayExpenses,
        weeklyExpenses,
        monthlyExpenses,
        closingBalance,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createTransaction(req, res, next) {
  try {
    let attachmentFileId = null;
    let attachmentName = '';

    if (req.file) {
      attachmentFileId = await saveBufferToGridFS(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      attachmentName = req.file.originalname;
    }

    const project = req.body.project || null;
    const scope = project ? 'PROJECT' : req.body.scope || 'COMPANY';

    const tx = await Transaction.create({
      date: new Date(req.body.date || Date.now()),
      type: req.body.type,
      scope,
      project,
      category: req.body.category,
      subCategory: req.body.subCategory || '',
      description: req.body.description,
      amount: roundCurrency(req.body.amount),
      paymentMethod: req.body.paymentMethod || 'Cash',
      partyName: req.body.partyName || '',
      incomeType: req.body.incomeType || '',
      customer: req.body.customer || null,
      attachmentFileId,
      attachmentName,
      notes: req.body.notes || '',
      sourceModule: req.body.sourceModule || 'DAILY',
      createdBy: req.user._id,
    });

    const populated = await Transaction.findById(tx._id)
      .populate('project', 'name')
      .populate('customer', 'name phone');

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

async function updateTransaction(req, res, next) {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });

    if (req.file) {
      if (tx.attachmentFileId) await deleteGridFSFile(tx.attachmentFileId);
      tx.attachmentFileId = await saveBufferToGridFS(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );
      tx.attachmentName = req.file.originalname;
    }

    const project = req.body.project !== undefined ? req.body.project || null : tx.project;
    const scope = project ? 'PROJECT' : req.body.scope || tx.scope;

    tx.date = req.body.date ? new Date(req.body.date) : tx.date;
    tx.type = req.body.type || tx.type;
    tx.scope = scope;
    tx.project = project;
    tx.category = req.body.category || tx.category;
    tx.subCategory = req.body.subCategory !== undefined ? req.body.subCategory : tx.subCategory;
    tx.description = req.body.description || tx.description;
    tx.amount = req.body.amount !== undefined ? roundCurrency(req.body.amount) : tx.amount;
    tx.paymentMethod = req.body.paymentMethod || tx.paymentMethod;
    tx.partyName = req.body.partyName !== undefined ? req.body.partyName : tx.partyName;
    tx.incomeType = req.body.incomeType !== undefined ? req.body.incomeType : tx.incomeType;
    tx.notes = req.body.notes !== undefined ? req.body.notes : tx.notes;

    await tx.save();
    res.json(tx);
  } catch (err) {
    next(err);
  }
}

async function deleteTransaction(req, res, next) {
  try {
    const tx = await Transaction.findById(req.params.id);
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });

    if (tx.attachmentFileId) {
      await deleteGridFSFile(tx.attachmentFileId);
    }
    await tx.deleteOne();
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
