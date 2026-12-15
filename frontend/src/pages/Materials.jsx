import { useEffect, useState } from 'react';
import { Plus, Trash2, IndianRupee } from 'lucide-react';
import api from '../utils/api';
import { MATERIAL_CATEGORIES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function Materials() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [projects, setProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    materialCategory: 'Cement',
    quantity: '',
    unit: 'Bags',
    rate: '',
    paidAmount: '',
    paymentStatus: 'PAID',
    supplierName: '',
    invoiceNumber: '',
    date: toInputDate(),
    project: '',
    paymentMethod: 'Cash',
    notes: '',
  });

  const loadAll = async () => {
    const [mRes, pRes] = await Promise.all([api.get('/materials'), api.get('/projects')]);
    setMaterials(mRes.data);
    setProjects(pRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const computedTotal = (Number(form.quantity || 0) * Number(form.rate || 0)).toFixed(2);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const total = Number(computedTotal);
    const paid =
      form.paymentStatus === 'PAID'
        ? total
        : form.paymentStatus === 'UNPAID'
        ? 0
        : Number(form.paidAmount || 0);

    await api.post('/materials', {
      ...form,
      quantity: Number(form.quantity),
      rate: Number(form.rate),
      totalAmount: total,
      paidAmount: paid,
    });
    setModalOpen(false);
    setForm({
      materialCategory: 'Cement',
      quantity: '',
      unit: 'Bags',
      rate: '',
      paidAmount: '',
      paymentStatus: 'PAID',
      supplierName: '',
      invoiceNumber: '',
      date: toInputDate(),
      project: '',
      paymentMethod: 'Cash',
      notes: '',
    });
    loadAll();
  };

  const handlePayDue = async (e) => {
    e.preventDefault();
    await api.post(`/materials/${payModal._id}/pay`, {
      amount: Number(payAmount),
      paymentMethod: payMethod,
      date: toInputDate(),
    });
    setPayModal(null);
    setPayAmount('');
    loadAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/materials/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Material Purchases</h2>
          <p className="text-xs text-slate-500">
            Unpaid & partial bills are tracked separately from cash expenses until paid
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Material Purchase
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Material</th>
              <th className="py-2 pr-4">Project</th>
              <th className="py-2 pr-4">Supplier / Inv</th>
              <th className="py-2 pr-4">Qty × Rate</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Balance Due</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {materials.map((m) => (
              <tr key={m._id}>
                <td className="py-2.5 pr-4">{formatDate(m.date)}</td>
                <td className="py-2.5 pr-4 font-semibold text-navy-900">{m.materialCategory}</td>
                <td className="py-2.5 pr-4">{m.project?.name || '-'}</td>
                <td className="py-2.5 pr-4">
                  {m.supplierName}
                  <span className="block text-xs text-slate-400">{m.invoiceNumber || 'No Inv'}</span>
                </td>
                <td className="py-2.5 pr-4 text-xs">
                  {m.quantity} {m.unit} × {formatINR(m.rate)}
                </td>
                <td className="py-2.5 pr-4 font-semibold">{formatINR(m.totalAmount)}</td>
                <td className="py-2.5 pr-4 font-bold text-amber-600">{formatINR(m.balanceAmount)}</td>
                <td className="py-2.5 pr-4">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      m.paymentStatus === 'PAID'
                        ? 'bg-emerald-100 text-emerald-700'
                        : m.paymentStatus === 'PARTIAL'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {m.paymentStatus}
                  </span>
                </td>
                <td className="py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {m.balanceAmount > 0 && (
                      <button
                        onClick={() => {
                          setPayModal(m);
                          setPayAmount(m.balanceAmount);
                        }}
                        className="btn-navy px-2.5 py-1 text-xs"
                      >
                        <IndianRupee className="h-3 w-3" /> Pay Due
                      </button>
                    )}
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => setDeleteTarget(m)}
                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Add Material Purchase" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              className="input-field"
              value={form.materialCategory}
              onChange={(e) => setForm({ ...form, materialCategory: e.target.value })}
            >
              {MATERIAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              required
              className="input-field"
              value={form.project}
              onChange={(e) => setForm({ ...form, project: e.target.value })}
            >
              <option value="">Select Project *</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
            <input
              type="number"
              step="0.01"
              required
              placeholder="Quantity *"
              className="input-field"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
            <input
              required
              placeholder="Unit (Bags, Tons, Sqft) *"
              className="input-field"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="Rate per Unit (₹) *"
              className="input-field"
              value={form.rate}
              onChange={(e) => setForm({ ...form, rate: e.target.value })}
            />
            <div className="flex items-center rounded-lg bg-slate-100 px-3 text-sm font-bold text-navy-900">
              Total: {formatINR(computedTotal)}
            </div>
            <input
              required
              placeholder="Supplier Name *"
              className="input-field"
              value={form.supplierName}
              onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
            />
            <input
              placeholder="Invoice Number"
              className="input-field"
              value={form.invoiceNumber}
              onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
            />
            <input
              type="date"
              required
              className="input-field"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <select
              className="input-field"
              value={form.paymentStatus}
              onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}
            >
              <option value="PAID">Paid in Full</option>
              <option value="PARTIAL">Partial Payment</option>
              <option value="UNPAID">Unpaid (Credit Bill)</option>
            </select>
          </div>
          {form.paymentStatus === 'PARTIAL' && (
            <input
              type="number"
              step="0.01"
              required
              placeholder="Paid Amount Now (₹)"
              className="input-field"
              value={form.paidAmount}
              onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
            />
          )}
          <select
            className="input-field"
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
          >
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Purchase</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(payModal)} title="Pay Supplier Balance" onClose={() => setPayModal(null)}>
        {payModal && (
          <form onSubmit={handlePayDue} className="space-y-3">
            <p className="text-sm text-slate-600">
              Supplier: <strong>{payModal.supplierName}</strong> | Balance Due:{' '}
              <strong className="text-amber-600">{formatINR(payModal.balanceAmount)}</strong>
            </p>
            <input
              type="number"
              step="0.01"
              max={payModal.balanceAmount}
              required
              className="input-field"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
            <select
              className="input-field"
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
            >
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Record Payment</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Material Purchase"
        message="This will remove the material bill and any linked payment transactions. Continue?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
