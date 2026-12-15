import { useEffect, useState } from 'react';
import { Plus, Wallet, CheckCircle2, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { EMPLOYEE_ROLES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function Employees() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [history, setHistory] = useState([]);
  const [empModal, setEmpModal] = useState(false);
  const [advModal, setAdvModal] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');

  const [empForm, setEmpForm] = useState({
    name: '',
    phone: '',
    role: 'Site Engineer',
    monthlySalary: '',
    joiningDate: toInputDate(),
  });
  const [advForm, setAdvForm] = useState({
    employee: '',
    month: new Date().toISOString().slice(0, 7),
    amount: '',
    paymentDate: toInputDate(),
    paymentMethod: 'Bank Transfer',
  });
  const [payForm, setPayForm] = useState({
    month: new Date().toISOString().slice(0, 7),
    otherDeductions: 0,
    paymentDate: toInputDate(),
    paymentMethod: 'Bank Transfer',
    notes: '',
  });

  const loadAll = async () => {
    const [eRes, hRes] = await Promise.all([
      api.get('/employees'),
      api.get('/employees/salaries/list'),
    ]);
    setEmployees(eRes.data);
    setHistory(hRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    await api.post('/employees', { ...empForm, monthlySalary: Number(empForm.monthlySalary) });
    setEmpModal(false);
    setEmpForm({ name: '', phone: '', role: 'Site Engineer', monthlySalary: '', joiningDate: toInputDate() });
    loadAll();
  };

  const handleAdvance = async (e) => {
    e.preventDefault();
    await api.post('/employees/salaries/advance', { ...advForm, amount: Number(advForm.amount) });
    setAdvModal(false);
    setAdvForm({ employee: '', month: new Date().toISOString().slice(0, 7), amount: '', paymentDate: toInputDate(), paymentMethod: 'Bank Transfer' });
    loadAll();
  };

  const handlePaySalary = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/employees/salaries/pay', {
        employee: payModal._id,
        ...payForm,
        otherDeductions: Number(payForm.otherDeductions || 0),
      });
      setPayModal(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Salary payment failed');
      setPayModal(null);
    }
  };

  const handleDeleteRecord = async () => {
    if (!deleteTarget) return;
    await api.delete(`/employees/salaries/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Employee & Staff Salaries</h2>
          <p className="text-xs text-slate-500">
            Monthly salaries with automatic advance deduction and duplicate-month protection
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAdvModal(true)} className="btn-secondary">
            <Wallet className="h-4 w-4" /> Give Advance
          </button>
          <button onClick={() => setEmpModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Staff
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Employee</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Monthly Salary</th>
              <th className="py-2 pr-4">Pending Advance</th>
              <th className="py-2 pr-4">Total Paid</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((emp) => (
              <tr key={emp._id}>
                <td className="py-2.5 pr-4 font-semibold text-navy-900">
                  {emp.name}
                  <span className="block text-xs font-normal text-slate-400">{emp.phone}</span>
                </td>
                <td className="py-2.5 pr-4">{emp.role}</td>
                <td className="py-2.5 pr-4 font-semibold">{formatINR(emp.monthlySalary)}</td>
                <td className="py-2.5 pr-4 text-amber-600">{formatINR(emp.pendingAdvance)}</td>
                <td className="py-2.5 pr-4 text-emerald-600">{formatINR(emp.totalPaid)}</td>
                <td className="py-2.5 text-right">
                  <button
                    onClick={() => setPayModal(emp)}
                    className="btn-navy px-3 py-1 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Pay Salary
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto">
        <h3 className="mb-3 text-base font-bold text-navy-900">Salary & Advance History</h3>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Employee</th>
              <th className="py-2 pr-4">Month</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Adv. Deducted</th>
              <th className="py-2 pr-4">Net Paid</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {history.map((h) => (
              <tr key={h._id}>
                <td className="py-2 pr-4">{formatDate(h.paymentDate)}</td>
                <td className="py-2 pr-4 font-medium">{h.employee?.name}</td>
                <td className="py-2 pr-4">{h.month}</td>
                <td className="py-2 pr-4">{h.type}</td>
                <td className="py-2 pr-4">{formatINR(h.advanceDeducted)}</td>
                <td className="py-2 pr-4 font-bold">{formatINR(h.netPaid)}</td>
                <td className="py-2 text-right">
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => setDeleteTarget(h)}
                      className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={empModal} title="Add Employee / Staff" onClose={() => setEmpModal(false)}>
        <form onSubmit={handleAddEmployee} className="space-y-3">
          <input required placeholder="Full Name *" className="input-field" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} />
          <input placeholder="Phone" className="input-field" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} />
          <select className="input-field" value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}>
            {EMPLOYEE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="number" required placeholder="Monthly Salary (₹) *" className="input-field" value={empForm.monthlySalary} onChange={(e) => setEmpForm({ ...empForm, monthlySalary: e.target.value })} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEmpModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Staff</button>
          </div>
        </form>
      </Modal>

      <Modal open={advModal} title="Give Staff Advance" onClose={() => setAdvModal(false)}>
        <form onSubmit={handleAdvance} className="space-y-3">
          <select required className="input-field" value={advForm.employee} onChange={(e) => setAdvForm({ ...advForm, employee: e.target.value })}>
            <option value="">Select Employee *</option>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.name} ({e.role})</option>)}
          </select>
          <input type="number" required placeholder="Advance Amount (₹) *" className="input-field" value={advForm.amount} onChange={(e) => setAdvForm({ ...advForm, amount: e.target.value })} />
          <input type="date" required className="input-field" value={advForm.paymentDate} onChange={(e) => setAdvForm({ ...advForm, paymentDate: e.target.value })} />
          <select className="input-field" value={advForm.paymentMethod} onChange={(e) => setAdvForm({ ...advForm, paymentMethod: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdvModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Record Advance</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payModal)} title={`Pay Salary — ${payModal?.name}`} onClose={() => setPayModal(null)}>
        {payModal && (
          <form onSubmit={handlePaySalary} className="space-y-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3 space-y-1">
              <p>Base Salary: <strong>{formatINR(payModal.monthlySalary)}</strong></p>
              <p>Pending Advance to Deduct: <strong className="text-amber-600">{formatINR(payModal.pendingAdvance)}</strong></p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Salary Month</label>
              <input type="month" required className="input-field" value={payForm.month} onChange={(e) => setPayForm({ ...payForm, month: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Other Deductions (₹)</label>
              <input type="number" className="input-field" value={payForm.otherDeductions} onChange={(e) => setPayForm({ ...payForm, otherDeductions: e.target.value })} />
            </div>
            <select className="input-field" value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Confirm & Pay</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Salary Record"
        message="This will also delete the linked accounting transaction. Continue?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRecord}
      />
    </div>
  );
}
