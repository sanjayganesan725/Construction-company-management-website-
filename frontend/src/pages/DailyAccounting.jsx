import { useEffect, useState } from 'react';
import { Plus, Trash2, Paperclip } from 'lucide-react';
import api from '../utils/api';
import { COMPANY_EXPENSE_CATEGORIES, INCOME_TYPES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function DailyAccounting() {
  const { user } = useAuth();
  const [data, setData] = useState({ transactions: [], summary: {} });
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [file, setFile] = useState(null);

  const [form, setForm] = useState({
    date: toInputDate(),
    type: 'EXPENSE',
    project: '',
    category: 'Miscellaneous expenses',
    description: '',
    amount: '',
    paymentMethod: 'Cash',
    partyName: '',
    notes: '',
  });

  const loadAll = async () => {
    const [txRes, pRes] = await Promise.all([api.get('/transactions'), api.get('/projects')]);
    setData(txRes.data);
    setProjects(pRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== null) fd.append(k, v);
    });
    fd.append('scope', form.project ? 'PROJECT' : 'COMPANY');
    fd.append('sourceModule', 'DAILY');
    if (file) fd.append('attachment', file);

    await api.post('/transactions', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setModalOpen(false);
    setFile(null);
    setForm({ date: toInputDate(), type: 'EXPENSE', project: '', category: 'Miscellaneous expenses', description: '', amount: '', paymentMethod: 'Cash', partyName: '', notes: '' });
    loadAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/transactions/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadAll();
  };

  const s = data.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Daily Accounting & Cash Book</h2>
          <p className="text-xs text-slate-500">Track daily income, daily/weekly/monthly expenses, receipts & closing balance</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Entry
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="card">
          <p className="text-xs text-slate-500">Total Income</p>
          <p className="mt-1 text-lg font-bold text-emerald-600">{formatINR(s.totalIncome)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Today&apos;s Expenses</p>
          <p className="mt-1 text-lg font-bold text-rose-600">{formatINR(s.todayExpenses)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Weekly Expenses</p>
          <p className="mt-1 text-lg font-bold text-orange-600">{formatINR(s.weeklyExpenses)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Monthly Expenses</p>
          <p className="mt-1 text-lg font-bold text-indigo-600">{formatINR(s.monthlyExpenses)}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-500">Closing Balance</p>
          <p className="mt-1 text-lg font-bold text-navy-900">{formatINR(s.closingBalance)}</p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Project</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Description / Party</th>
              <th className="py-2 pr-4">Receipt</th>
              <th className="py-2 pr-4 text-right">Amount</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.transactions.map((tx) => (
              <tr key={tx._id}>
                <td className="py-2.5 pr-4">{formatDate(tx.date)}</td>
                <td className="py-2.5 pr-4">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tx.type === 'INCOME' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                    {tx.type}
                  </span>
                </td>
                <td className="py-2.5 pr-4">{tx.project?.name || 'Company'}</td>
                <td className="py-2.5 pr-4">{tx.category}</td>
                <td className="py-2.5 pr-4">
                  {tx.description}
                  {tx.partyName && <span className="block text-xs text-slate-400">{tx.partyName}</span>}
                </td>
                <td className="py-2.5 pr-4">
                  {tx.attachmentFileId ? (
                    <a
                      href={`/api/files/${tx.attachmentFileId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 hover:underline"
                    >
                      <Paperclip className="h-3.5 w-3.5" /> View
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
                <td className={`py-2.5 pr-4 text-right font-bold ${tx.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatINR(tx.amount)}
                </td>
                <td className="py-2.5 text-right">
                  {user?.role === 'admin' && (
                    <button onClick={() => setDeleteTarget(tx)} className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="New Daily Accounting Entry" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select className="input-field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, category: e.target.value === 'INCOME' ? INCOME_TYPES[0] : COMPANY_EXPENSE_CATEGORIES[0] })}>
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
            <input type="date" required className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <select className="input-field" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
            <option value="">Company (General)</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {(form.type === 'INCOME' ? INCOME_TYPES : COMPANY_EXPENSE_CATEGORIES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input required placeholder="Description *" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input type="number" step="0.01" required placeholder="Amount (₹) *" className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className="input-field" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input placeholder="Paid to / Received from" className="input-field" value={form.partyName} onChange={(e) => setForm({ ...form, partyName: e.target.value })} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Bill / Receipt Attachment (JPG, PNG, PDF &le; 4 MB)</label>
            <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="text-xs" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <textarea rows={2} placeholder="Notes" className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Entry</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message="Are you sure you want to delete this transaction?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
