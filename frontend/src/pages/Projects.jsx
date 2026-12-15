import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, MapPin, Phone, Eye } from 'lucide-react';
import api from '../utils/api';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '',
  location: '',
  customerName: '',
  customerPhone: '',
  startDate: toInputDate(),
  completionDate: '',
  contractAmount: '',
  budgetAllocation: '',
  status: 'Active',
  notes: '',
};

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailData, setDetailData] = useState(null);

  const loadProjects = () => {
    setLoading(true);
    api
      .get('/projects')
      .then((res) => setProjects(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      location: p.location,
      customerName: p.customerName,
      customerPhone: p.customerPhone || '',
      startDate: toInputDate(p.startDate),
      completionDate: p.completionDate ? toInputDate(p.completionDate) : '',
      contractAmount: p.contractAmount,
      budgetAllocation: p.budgetAllocation || '',
      status: p.status,
      notes: p.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      contractAmount: Number(form.contractAmount),
      budgetAllocation: Number(form.budgetAllocation || 0),
      completionDate: form.completionDate || null,
    };
    if (editingId) {
      await api.put(`/projects/${editingId}`, payload);
    } else {
      await api.post('/projects', payload);
    }
    setModalOpen(false);
    loadProjects();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/projects/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadProjects();
  };

  const viewFinancials = async (projectId) => {
    const res = await api.get(`/projects/${projectId}/financials`);
    setDetailData(res.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Construction Projects</h2>
          <p className="text-xs text-slate-500">
            Track contract value, budget allocation, and real-time project profit/loss
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> New Project
        </button>
      </div>

      {loading ? (
        <div className="card py-10 text-center text-sm text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card py-12 text-center text-sm text-slate-400">
          No projects yet. Click &quot;New Project&quot; to create your first construction site.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div key={p._id} className="card flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-navy-900">{p.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-accent-500" /> {p.location}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : p.status === 'Completed'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs">
                  <p className="font-semibold text-navy-900">{p.customerName}</p>
                  {p.customerPhone && (
                    <p className="mt-0.5 flex items-center gap-1 text-slate-500">
                      <Phone className="h-3 w-3" /> {p.customerPhone}
                    </p>
                  )}
                  <p className="mt-1 text-slate-500">
                    Start: {formatDate(p.startDate)}
                    {p.completionDate ? ` | End: ${formatDate(p.completionDate)}` : ''}
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-100 p-2">
                    <span className="text-slate-500">Contract</span>
                    <p className="font-bold text-navy-900">{formatINR(p.contractAmount)}</p>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2">
                    <span className="text-slate-500">Income Recd.</span>
                    <p className="font-bold text-emerald-600">{formatINR(p.incomeReceived)}</p>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2">
                    <span className="text-slate-500">Expenses Paid</span>
                    <p className="font-bold text-rose-600">{formatINR(p.expensesPaid)}</p>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2">
                    <span className="text-slate-500">Profit / Loss</span>
                    <p
                      className={`font-bold ${
                        p.profitOrLoss >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatINR(p.profitOrLoss)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  onClick={() => viewFinancials(p._id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" /> Financials
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Project' : 'Create Construction Project'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Project Name *</label>
              <input
                required
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Location *</label>
              <input
                required
                className="input-field"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Customer Name *</label>
              <input
                required
                className="input-field"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Customer Phone</label>
              <input
                className="input-field"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Start Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Completion Date</label>
              <input
                type="date"
                className="input-field"
                value={form.completionDate}
                onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Contract Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                required
                className="input-field"
                value={form.contractAmount}
                onChange={(e) => setForm({ ...form, contractAmount: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Budget Allocation (₹)</label>
              <input
                type="number"
                step="0.01"
                className="input-field"
                value={form.budgetAllocation}
                onChange={(e) => setForm({ ...form, budgetAllocation: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Status</label>
            <select
              className="input-field"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Planning">Planning</option>
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Notes</label>
            <textarea
              rows={2}
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Financial Breakdown Modal */}
      <Modal
        open={Boolean(detailData)}
        title={detailData ? `${detailData.project.name} — Financial Summary` : ''}
        onClose={() => setDetailData(null)}
        maxWidth="max-w-2xl"
      >
        {detailData && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Income</p>
                <p className="font-bold text-emerald-600">{formatINR(detailData.incomeReceived)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Expenses Paid</p>
                <p className="font-bold text-rose-600">{formatINR(detailData.expensesPaid)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Unpaid Bills</p>
                <p className="font-bold text-amber-600">{formatINR(detailData.unpaidBills)}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Customer Due</p>
                <p className="font-bold text-navy-900">{formatINR(detailData.customerBalance)}</p>
              </div>
            </div>
            <p className="text-xs text-slate-600">
              Budget Utilization: <strong>{detailData.budgetUtilizationPct}%</strong> | Net Profit/Loss:{' '}
              <strong className={detailData.profitOrLoss >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                {formatINR(detailData.profitOrLoss)}
              </strong>
            </p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
