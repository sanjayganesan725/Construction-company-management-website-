import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { INCOME_TYPES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function Income() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    date: toInputDate(),
    project: '',
    incomeType: 'Customer advances',
    description: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    partyName: '',
    notes: '',
  });

  const loadAll = async () => {
    const [txRes, pRes] = await Promise.all([
      api.get('/transactions?type=INCOME'),
      api.get('/projects'),
    ]);
    setRows(txRes.data.transactions);
    setProjects(pRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/transactions', {
      ...form,
      type: 'INCOME',
      scope: form.project ? 'PROJECT' : 'COMPANY',
      project: form.project || null,
      category: form.incomeType,
      amount: Number(form.amount),
      sourceModule: 'INCOME',
    });
    setModalOpen(false);
    setForm({ date: toInputDate(), project: '', incomeType: 'Customer advances', description: '', amount: '', paymentMethod: 'Bank Transfer', partyName: '', notes: '' });
    loadAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/transactions/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Income & Customer Receipts</h2>
          <p className="text-xs text-slate-500">Customer advances, milestone payments, final settlements & outstanding tracking</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Record Income
        </button>
      </div>

      {/* Customer Outstanding Summary per Project */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {projects.map((p) => (
          <div key={p._id} className="card">
            <p className="truncate text-xs font-semibold text-slate-500">{p.name}</p>
            <p className="mt-1 text-lg font-bold text-navy-900">{formatINR(p.customerBalance)}</p>
            <p className="text-[11px] text-slate-400">
              Outstanding of {formatINR(p.contractAmount)}
            </p>
          </div>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Income Type</th>
              <th className="py-2 pr-4">Project</th>
              <th className="py-2 pr-4">Received From</th>
              <th className="py-2 pr-4">Method</th>
              <th className="py-2 pr-4 text-right">Amount</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r._id}>
                <td className="py-2.5 pr-4">{formatDate(r.date)}</td>
                <td className="py-2.5 pr-4 font-semibold text-navy-900">{r.incomeType || r.category}</td>
                <td className="py-2.5 pr-4">{r.project?.name || 'General'}</td>
                <td className="py-2.5 pr-4">{r.partyName || '-'}</td>
                <td className="py-2.5 pr-4">{r.paymentMethod}</td>
                <td className="py-2.5 pr-4 text-right font-bold text-emerald-600">{formatINR(r.amount)}</td>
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

      <Modal open={modalOpen} title="Record Income Receipt" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="date" required className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <select className="input-field" value={form.incomeType} onChange={(e) => setForm({ ...form, incomeType: e.target.value })}>
            {INCOME_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input-field" value={form.project} onChange={(e) => {
            const proj = projects.find((p) => p._id === e.target.value);
            setForm({ ...form, project: e.target.value, partyName: proj ? proj.customerName : form.partyName });
          }}>
            <option value="">General / Other Income</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input required placeholder="Received From (Customer/Party) *" className="input-field" value={form.partyName} onChange={(e) => setForm({ ...form, partyName: e.target.value })} />
          <input required placeholder="Description *" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input type="number" step="0.01" required placeholder="Amount (₹) *" className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          <select className="input-field" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Income</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Income Record"
        message="Are you sure you want to delete this income entry?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
