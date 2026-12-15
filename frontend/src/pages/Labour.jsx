import { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Wallet } from 'lucide-react';
import api from '../utils/api';
import { LABOUR_CATEGORIES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function Labour() {
  const { user } = useAuth();
  const [tab, setTab] = useState('directory');
  const [labourers, setLabourers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);

  const [labModal, setLabModal] = useState(false);
  const [labForm, setLabForm] = useState({
    name: '',
    phone: '',
    category: 'Mason',
    dailyWage: '',
    overtimeHourlyRate: '',
  });

  const [attForm, setAttForm] = useState({
    labourer: '',
    project: '',
    date: toInputDate(),
    status: 'Present',
    overtimeHours: 0,
  });

  const [advModal, setAdvModal] = useState(false);
  const [advForm, setAdvForm] = useState({
    labourer: '',
    project: '',
    date: toInputDate(),
    amount: '',
    paymentMethod: 'Cash',
    notes: '',
  });

  const [settleTarget, setSettleTarget] = useState(null);
  const [settleMethod, setSettleMethod] = useState('Cash');
  const [deletePayTarget, setDeletePayTarget] = useState(null);
  const [error, setError] = useState('');

  const loadAll = async () => {
    const [labRes, projRes, attRes, payRes] = await Promise.all([
      api.get('/labour'),
      api.get('/projects'),
      api.get('/labour/attendance/list'),
      api.get('/labour/payments/list'),
    ]);
    setLabourers(labRes.data);
    setProjects(projRes.data);
    setAttendance(attRes.data);
    setPayments(payRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateLabourer = async (e) => {
    e.preventDefault();
    setError('');
    await api.post('/labour', {
      ...labForm,
      dailyWage: Number(labForm.dailyWage),
      overtimeHourlyRate: Number(labForm.overtimeHourlyRate || 0),
    });
    setLabModal(false);
    setLabForm({ name: '', phone: '', category: 'Mason', dailyWage: '', overtimeHourlyRate: '' });
    loadAll();
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/labour/attendance', {
        ...attForm,
        overtimeHours: Number(attForm.overtimeHours || 0),
      });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance');
    }
  };

  const handleRecordAdvance = async (e) => {
    e.preventDefault();
    setError('');
    await api.post('/labour/payments/advance', {
      ...advForm,
      amount: Number(advForm.amount),
      project: advForm.project || null,
    });
    setAdvModal(false);
    setAdvForm({ labourer: '', project: '', date: toInputDate(), amount: '', paymentMethod: 'Cash', notes: '' });
    loadAll();
  };

  const handleSettleSalary = async () => {
    if (!settleTarget) return;
    setError('');
    try {
      await api.post('/labour/payments/settle', {
        labourer: settleTarget._id,
        date: toInputDate(),
        paymentMethod: settleMethod,
      });
      setSettleTarget(null);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Salary settlement failed');
      setSettleTarget(null);
    }
  };

  const handleDeletePayment = async () => {
    if (!deletePayTarget) return;
    await api.delete(`/labour/payments/${deletePayTarget._id}`);
    setDeletePayTarget(null);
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
        <div className="flex flex-wrap gap-2">
          {[
            ['directory', 'Workers & Balances'],
            ['attendance', 'Attendance & OT'],
            ['history', 'Payment History'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === key
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button onClick={() => setAdvModal(true)} className="btn-secondary">
            <Wallet className="h-4 w-4" /> Give Advance
          </button>
          <button onClick={() => setLabModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Worker
          </button>
        </div>
      </div>

      {tab === 'directory' && (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Daily Wage</th>
                <th className="py-2.5 pr-4">Earned (Unsettled)</th>
                <th className="py-2.5 pr-4">Advance Due</th>
                <th className="py-2.5 pr-4">Balance Payable</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labourers.map((l) => (
                <tr key={l._id}>
                  <td className="py-2.5 pr-4 font-semibold text-navy-900">
                    {l.name}
                    <span className="block text-xs font-normal text-slate-400">{l.phone}</span>
                  </td>
                  <td className="py-2.5 pr-4">{l.category}</td>
                  <td className="py-2.5 pr-4">{formatINR(l.dailyWage)}</td>
                  <td className="py-2.5 pr-4 text-slate-700">{formatINR(l.earnedUnsettled)}</td>
                  <td className="py-2.5 pr-4 text-amber-600">{formatINR(l.advanceUnsettled)}</td>
                  <td className="py-2.5 pr-4 font-bold text-emerald-600">
                    {formatINR(l.balancePayable)}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      disabled={l.earnedUnsettled <= 0}
                      onClick={() => setSettleTarget(l)}
                      className="btn-navy px-3 py-1 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Settle Salary
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="space-y-4">
          <form onSubmit={handleMarkAttendance} className="card grid grid-cols-1 gap-3 sm:grid-cols-6">
            <select
              required
              className="input-field"
              value={attForm.labourer}
              onChange={(e) => setAttForm({ ...attForm, labourer: e.target.value })}
            >
              <option value="">Select Worker *</option>
              {labourers.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name} ({l.category})
                </option>
              ))}
            </select>
            <select
              required
              className="input-field"
              value={attForm.project}
              onChange={(e) => setAttForm({ ...attForm, project: e.target.value })}
            >
              <option value="">Select Project *</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              className="input-field"
              value={attForm.date}
              onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
            />
            <select
              className="input-field"
              value={attForm.status}
              onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}
            >
              <option value="Present">Present</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
            </select>
            <input
              type="number"
              step="0.5"
              min="0"
              placeholder="OT Hours"
              className="input-field"
              value={attForm.overtimeHours}
              onChange={(e) => setAttForm({ ...attForm, overtimeHours: e.target.value })}
            />
            <button type="submit" className="btn-primary">
              Save Attendance
            </button>
          </form>

          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Worker</th>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">OT Hrs</th>
                  <th className="py-2 pr-4">Wage Earned</th>
                  <th className="py-2">Settled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((a) => (
                  <tr key={a._id}>
                    <td className="py-2 pr-4">{formatDate(a.date)}</td>
                    <td className="py-2 pr-4 font-medium">{a.labourer?.name}</td>
                    <td className="py-2 pr-4">{a.project?.name}</td>
                    <td className="py-2 pr-4">{a.status}</td>
                    <td className="py-2 pr-4">{a.overtimeHours}</td>
                    <td className="py-2 pr-4 font-semibold">{formatINR(a.wageEarned)}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          a.isSettled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {a.isSettled ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Worker</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Gross</th>
                <th className="py-2 pr-4">Adv. Deducted</th>
                <th className="py-2 pr-4">Net Paid</th>
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-2 pr-4">{formatDate(p.date)}</td>
                  <td className="py-2 pr-4 font-medium">{p.labourer?.name}</td>
                  <td className="py-2 pr-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.type === 'SALARY' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {p.type}
                    </span>
                  </td>
                  <td className="py-2 pr-4">{formatINR(p.grossWage)}</td>
                  <td className="py-2 pr-4">{formatINR(p.advanceDeducted)}</td>
                  <td className="py-2 pr-4 font-bold">{formatINR(p.netPaid)}</td>
                  <td className="py-2 pr-4">{p.paymentMethod}</td>
                  <td className="py-2 text-right">
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => setDeletePayTarget(p)}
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
      )}

      {/* Add Worker Modal */}
      <Modal open={labModal} title="Add Labourer" onClose={() => setLabModal(false)}>
        <form onSubmit={handleCreateLabourer} className="space-y-3">
          <input
            required
            placeholder="Worker Name *"
            className="input-field"
            value={labForm.name}
            onChange={(e) => setLabForm({ ...labForm, name: e.target.value })}
          />
          <input
            placeholder="Phone Number"
            className="input-field"
            value={labForm.phone}
            onChange={(e) => setLabForm({ ...labForm, phone: e.target.value })}
          />
          <select
            className="input-field"
            value={labForm.category}
            onChange={(e) => setLabForm({ ...labForm, category: e.target.value })}
          >
            {LABOUR_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="number"
            required
            placeholder="Daily Wage (₹) *"
            className="input-field"
            value={labForm.dailyWage}
            onChange={(e) => setLabForm({ ...labForm, dailyWage: e.target.value })}
          />
          <input
            type="number"
            placeholder="Overtime Hourly Rate (₹, optional)"
            className="input-field"
            value={labForm.overtimeHourlyRate}
            onChange={(e) => setLabForm({ ...labForm, overtimeHourlyRate: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLabModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Worker</button>
          </div>
        </form>
      </Modal>

      {/* Advance Modal */}
      <Modal open={advModal} title="Record Labour Advance" onClose={() => setAdvModal(false)}>
        <form onSubmit={handleRecordAdvance} className="space-y-3">
          <select
            required
            className="input-field"
            value={advForm.labourer}
            onChange={(e) => setAdvForm({ ...advForm, labourer: e.target.value })}
          >
            <option value="">Select Worker *</option>
            {labourers.map((l) => (
              <option key={l._id} value={l._id}>{l.name} ({l.category})</option>
            ))}
          </select>
          <select
            className="input-field"
            value={advForm.project}
            onChange={(e) => setAdvForm({ ...advForm, project: e.target.value })}
          >
            <option value="">Company / General</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
          <input
            type="date"
            required
            className="input-field"
            value={advForm.date}
            onChange={(e) => setAdvForm({ ...advForm, date: e.target.value })}
          />
          <input
            type="number"
            required
            placeholder="Advance Amount (₹) *"
            className="input-field"
            value={advForm.amount}
            onChange={(e) => setAdvForm({ ...advForm, amount: e.target.value })}
          />
          <select
            className="input-field"
            value={advForm.paymentMethod}
            onChange={(e) => setAdvForm({ ...advForm, paymentMethod: e.target.value })}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdvModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Record Advance</button>
          </div>
        </form>
      </Modal>

      {/* Settle Salary Modal */}
      <Modal
        open={Boolean(settleTarget)}
        title={`Settle Salary — ${settleTarget?.name}`}
        onClose={() => setSettleTarget(null)}
      >
        {settleTarget && (
          <div className="space-y-4 text-sm">
            <div className="rounded-lg bg-slate-50 p-3 space-y-1">
              <p>Earned Wages: <strong>{formatINR(settleTarget.earnedUnsettled)}</strong></p>
              <p>Advance Deducted: <strong className="text-amber-600">{formatINR(Math.min(settleTarget.advanceUnsettled, settleTarget.earnedUnsettled))}</strong></p>
              <p>Net Payable Now: <strong className="text-emerald-600">{formatINR(Math.max(0, settleTarget.balancePayable))}</strong></p>
            </div>
            <select
              className="input-field"
              value={settleMethod}
              onChange={(e) => setSettleMethod(e.target.value)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setSettleTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleSettleSalary} className="btn-primary">Confirm & Pay</button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deletePayTarget)}
        title="Delete Payment"
        message="This will revert the payment from the accounting ledger. Continue?"
        onCancel={() => setDeletePayTarget(null)}
        onConfirm={handleDeletePayment}
      />
    </div>
  );
}
