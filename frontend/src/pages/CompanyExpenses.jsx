import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { COMPANY_EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function CompanyExpenses() {
  const { user, settings } = useAuth();
  const [rows, setRows] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    date: toInputDate(),
    category: 'Office rent',
    description: '',
    amount: '',
    paymentMethod: 'Cash',
    partyName: '',
    notes: '',
  });

  const categories = settings?.expenseCategories?.length
    ? settings.expenseCategories
    : COMPANY_EXPENSE_CATEGORIES;

  const loadData = () => {
    api.get('/transactions?type=EXPENSE&scope=COMPANY').then((res) => setRows(res.data.transactions));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/transactions', {
      ...form,
      type: 'EXPENSE',
      scope: 'COMPANY',
      amount: Number(form.amount),
      sourceModule: 'COMPANY_EXPENSE',
    });
    setModalOpen(false);
    setForm({ date: toInputDate(), category: categories[0] || 'Office rent', description: '', amount: '', paymentMethod: 'Cash', partyName: '', notes: '' });
    loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/transactions/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Other Company Expenses</h2>
          <p className="text-xs text-slate-500">Overhead & administrative expenses separated from site project costs</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Company Expense
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Description</th>
              <th className="py-2 pr-4">Paid To</th>
              <th className="py-2 pr-4">Method</th>
              <th className="py-2 pr-4 text-right">Amount</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r._id}>
                <td className="py-2.5 pr-4">{formatDate(r.date)}</td>
                <td className="py-2.5 pr-4 font-semibold text-navy-900">{r.category}</td>
                <td className="py-2.5 pr-4">{r.description}</td>
                <td className="py-2.5 pr-4">{r.partyName || '-'}</td>
                <td className="py-2.5 pr-4">{r.paymentMethod}</td>
                <td className="py-2.5 pr-4 text-right font-bold text-rose-600">{formatINR(r.amount)}</td>
                <td className="py-2.5 text-right">
                  {user?.role === 'admin' && (
                    <button onClick={() => setDeleteTarget(r)} className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Add Company Expense" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="date" required className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input required placeholder="Description *" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input type="number" step="0.01" required placeholder="Amount (₹) *" className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <input placeholder="Paid To" className="input-field" value={form.partyName} onChange={(e) => setForm({ ...form, partyName: e.target.value })} />
          <select className="input-field" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Expense</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Expense"
        message="Are you sure you want to delete this expense?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
