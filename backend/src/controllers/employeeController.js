const Employee = require('../models/Employee');
const EmployeeSalary = require('../models/EmployeeSalary');
const Transaction = require('../models/Transaction');
const { roundCurrency, subCurrency } = require('../utils/currency');

async function getEmployees(_req, res, next) {
  try {
    const [employees, unsettledAdvances, salaryHistory] = await Promise.all([
      Employee.find().sort({ name: 1 }).lean(),
      EmployeeSalary.find({ type: 'ADVANCE', isAdvanceSettled: false }).lean(),
      EmployeeSalary.find().sort({ paymentDate: -1 }).lean(),
    ]);

    const enriched = employees.map((e) => {
      const eid = String(e._id);
      const pendingAdvance = roundCurrency(
        unsettledAdvances
          .filter((a) => String(a.employee) === eid)
          .reduce((s, a) => s + a.netPaid, 0)
      );
      const totalPaid = roundCurrency(
        salaryHistory
          .filter((s) => String(s.employee) === eid)
          .reduce((sum, s) => sum + s.netPaid, 0)
      );
      return { ...e, pendingAdvance, totalPaid };
    });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

async function createEmployee(req, res, next) {
  try {
    const employee = await Employee.create(req.body);
    res.status(201).json(employee);
  } catch (err) {
    next(err);
  }
}

async function updateEmployee(req, res, next) {
  try {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (err) {
    next(err);
  }
}

async function deleteEmployee(req, res, next) {
  try {
    const deleted = await Employee.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    next(err);
  }
}

async function recordEmployeeAdvance(req, res, next) {
  try {
    const { employee: employeeId, month, amount, paymentDate, paymentMethod, notes } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const paidAmt = roundCurrency(amount);
    if (paidAmt <= 0) return res.status(400).json({ message: 'Amount must be greater than 0' });

    const payDate = new Date(paymentDate || Date.now());
    const record = await EmployeeSalary.create({
      employee: employee._id,
      month: month || payDate.toISOString().slice(0, 7),
      type: 'ADVANCE',
      netPaid: paidAmt,
      paymentDate: payDate,
      paymentMethod: paymentMethod || 'Bank Transfer',
      notes: notes || '',
    });

    const tx = await Transaction.create({
      date: payDate,
      type: 'EXPENSE',
      scope: 'COMPANY',
      category: 'Employee Advance',
      subCategory: employee.role,
      description: `Advance paid to ${employee.name} (${employee.role})`,
      amount: paidAmt,
      paymentMethod: record.paymentMethod,
      partyName: employee.name,
      notes: notes || '',
      sourceModule: 'EMPLOYEE',
      sourceId: record._id,
      createdBy: req.user._id,
    });

    record.transactionId = tx._id;
    await record.save();

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
}

async function payEmployeeSalary(req, res, next) {
  try {
    const { employee: employeeId, month, otherDeductions = 0, paymentDate, paymentMethod, notes } = req.body;
    const employee = await Employee.findById(employeeId);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const existingSalary = await EmployeeSalary.findOne({
      employee: employee._id,
      month,
      type: 'SALARY',
    });
    if (existingSalary) {
      return res.status(409).json({
        message: `Salary for ${employee.name} for ${month} has already been paid (Rule #1: never calculate salary twice)`,
      });
    }

    const unsettledAdvances = await EmployeeSalary.find({
      employee: employee._id,
      type: 'ADVANCE',
      isAdvanceSettled: false,
    });

    const baseSalary = roundCurrency(employee.monthlySalary);
    const totalAdvance = roundCurrency(
      unsettledAdvances.reduce((s, a) => s + a.netPaid, 0)
    );
    const deductions = roundCurrency(otherDeductions);
    const afterOther = Math.max(0, subCurrency(baseSalary, deductions));
    const advanceDeducted = Math.min(totalAdvance, afterOther);
    const netPaid = Math.max(0, subCurrency(afterOther, advanceDeducted));

    const payDate = new Date(paymentDate || Date.now());
    const salaryRecord = await EmployeeSalary.create({
      employee: employee._id,
      month,
      type: 'SALARY',
      baseSalary,
      advanceDeducted,
      otherDeductions: deductions,
      netPaid,
      paymentDate: payDate,
      paymentMethod: paymentMethod || 'Bank Transfer',
      notes: notes || '',
    });

    if (unsettledAdvances.length > 0) {
      await EmployeeSalary.updateMany(
        { _id: { $in: unsettledAdvances.map((a) => a._id) } },
        { $set: { isAdvanceSettled: true, settledBySalaryId: salaryRecord._id } }
      );
      const excessAdvance = subCurrency(totalAdvance, advanceDeducted);
      if (excessAdvance > 0) {
        await EmployeeSalary.create({
          employee: employee._id,
          month,
          type: 'ADVANCE',
          netPaid: excessAdvance,
          paymentDate: payDate,
          paymentMethod: paymentMethod || 'Bank Transfer',
          notes: 'Carried forward excess advance',
        });
      }
    }

    if (netPaid > 0) {
      const tx = await Transaction.create({
        date: payDate,
        type: 'EXPENSE',
        scope: 'COMPANY',
        category: 'Employee Salary',
        subCategory: employee.role,
        description: `Salary for ${employee.name} (${month})`,
        amount: netPaid,
        paymentMethod: salaryRecord.paymentMethod,
        partyName: employee.name,
        notes: notes || '',
        sourceModule: 'EMPLOYEE',
        sourceId: salaryRecord._id,
        createdBy: req.user._id,
      });
      salaryRecord.transactionId = tx._id;
      await salaryRecord.save();
    }

    res.status(201).json(salaryRecord);
  } catch (err) {
    next(err);
  }
}

async function getEmployeeSalaryHistory(req, res, next) {
  try {
    const filter = {};
    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.month) filter.month = req.query.month;
    const list = await EmployeeSalary.find(filter)
      .populate('employee', 'name role phone')
      .sort({ paymentDate: -1 })
      .lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
}

async function deleteEmployeeSalaryRecord(req, res, next) {
  try {
    const rec = await EmployeeSalary.findById(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Salary record not found' });

    if (rec.type === 'SALARY') {
      await EmployeeSalary.updateMany(
        { settledBySalaryId: rec._id },
        { $set: { isAdvanceSettled: false, settledBySalaryId: null } }
      );
    }

    if (rec.transactionId) {
      await Transaction.findByIdAndDelete(rec.transactionId);
    }
    await rec.deleteOne();
    res.json({ message: 'Salary record deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  recordEmployeeAdvance,
  payEmployeeSalary,
  getEmployeeSalaryHistory,
  deleteEmployeeSalaryRecord,
};
