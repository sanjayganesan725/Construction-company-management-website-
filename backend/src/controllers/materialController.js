const MaterialPurchase = require('../models/MaterialPurchase');
const Transaction = require('../models/Transaction');
const { roundCurrency, mulCurrency, subCurrency, addCurrency } = require('../utils/currency');
const { startOfDay, endOfDay } = require('../utils/date');

function computePaymentFields(totalAmount, paidAmountInput) {
  const total = roundCurrency(totalAmount);
  const paid = Math.min(total, Math.max(0, roundCurrency(paidAmountInput)));
  const balance = Math.max(0, subCurrency(total, paid));
  let paymentStatus = 'UNPAID';
  if (balance === 0 && total > 0) paymentStatus = 'PAID';
  else if (paid > 0) paymentStatus = 'PARTIAL';
  return { totalAmount: total, paidAmount: paid, balanceAmount: balance, paymentStatus };
}

async function getMaterialPurchases(req, res, next) {
  try {
    const filter = {};
    if (req.query.project) filter.project = req.query.project;
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = startOfDay(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = endOfDay(req.query.endDate);
    }

    const list = await MaterialPurchase.find(filter)
      .populate('project', 'name')
      .populate('supplier', 'name phone')
      .sort({ date: -1 })
      .lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
}

async function createMaterialPurchase(req, res, next) {
  try {
    const qty = Number(req.body.quantity);
    const rate = Number(req.body.rate);
    const computedTotal = req.body.totalAmount !== undefined
      ? roundCurrency(req.body.totalAmount)
      : mulCurrency(rate, qty);

    const paidInput =
      req.body.paymentStatus === 'UNPAID'
        ? 0
        : req.body.paidAmount !== undefined
        ? req.body.paidAmount
        : computedTotal;

    const payFields = computePaymentFields(computedTotal, paidInput);

    const purchase = await MaterialPurchase.create({
      ...req.body,
      quantity: qty,
      rate: roundCurrency(rate),
      ...payFields,
    });

    if (payFields.paidAmount > 0) {
      const tx = await Transaction.create({
        date: purchase.date,
        type: 'EXPENSE',
        scope: 'PROJECT',
        project: purchase.project,
        category: 'Material Purchase',
        subCategory: purchase.materialCategory,
        description: `${purchase.materialCategory} (${purchase.quantity} ${purchase.unit}) - Inv: ${purchase.invoiceNumber || 'N/A'}`,
        amount: payFields.paidAmount,
        paymentMethod: purchase.paymentMethod || 'Cash',
        partyName: purchase.supplierName,
        notes: purchase.notes || '',
        sourceModule: 'MATERIAL',
        sourceId: purchase._id,
        createdBy: req.user._id,
      });
      purchase.transactionIds = [tx._id];
      await purchase.save();
    }

    res.status(201).json(purchase);
  } catch (err) {
    next(err);
  }
}

async function payMaterialDue(req, res, next) {
  try {
    const purchase = await MaterialPurchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ message: 'Material purchase not found' });

    const payNow = roundCurrency(req.body.amount);
    if (payNow <= 0 || payNow > purchase.balanceAmount) {
      return res.status(400).json({
        message: `Payment must be between ₹1 and balance ₹${purchase.balanceAmount}`,
      });
    }

    const newPaid = addCurrency(purchase.paidAmount, payNow);
    const payFields = computePaymentFields(purchase.totalAmount, newPaid);
    purchase.paidAmount = payFields.paidAmount;
    purchase.balanceAmount = payFields.balanceAmount;
    purchase.paymentStatus = payFields.paymentStatus;

    const tx = await Transaction.create({
      date: new Date(req.body.date || Date.now()),
      type: 'EXPENSE',
      scope: 'PROJECT',
      project: purchase.project,
      category: 'Material Purchase',
      subCategory: purchase.materialCategory,
      description: `Due payment for ${purchase.materialCategory} - Inv: ${purchase.invoiceNumber || 'N/A'}`,
      amount: payNow,
      paymentMethod: req.body.paymentMethod || 'Cash',
      partyName: purchase.supplierName,
      notes: req.body.notes || '',
      sourceModule: 'MATERIAL',
      sourceId: purchase._id,
      createdBy: req.user._id,
    });

    purchase.transactionIds.push(tx._id);
    await purchase.save();

    res.json(purchase);
  } catch (err) {
    next(err);
  }
}

async function deleteMaterialPurchase(req, res, next) {
  try {
    const purchase = await MaterialPurchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ message: 'Material purchase not found' });

    if (purchase.transactionIds && purchase.transactionIds.length > 0) {
      await Transaction.deleteMany({ _id: { $in: purchase.transactionIds } });
    }
    await purchase.deleteOne();
    res.json({ message: 'Material purchase and linked transactions deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMaterialPurchases,
  createMaterialPurchase,
  payMaterialDue,
  deleteMaterialPurchase,
};
