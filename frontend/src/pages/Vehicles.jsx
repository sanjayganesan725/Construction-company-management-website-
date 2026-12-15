import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { VEHICLE_TYPES, VEHICLE_EXPENSE_TYPES, PAYMENT_METHODS } from '../utils/constants';
import { formatINR, formatDate, toInputDate } from '../utils/format';
import { Modal, ConfirmModal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';

export default function Vehicles() {
  const { user } = useAuth();
  const [tab, setTab] = useState('expenses');
  const [vehicles, setVehicles] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [projects, setProjects] = useState([]);

  const [vehModal, setVehModal] = useState(false);
  const [vehForm, setVehForm] = useState({ vehicleNumber: '', vehicleType: 'Lorry', ownerType: 'Company', driverName: '' });

  const [expModal, setExpModal] = useState(false);
  const [expForm, setExpForm] = useState({
    vehicleNumber: '',
    vehicleType: 'Lorry',
    expenseType: 'Diesel and petrol',
    date: toInputDate(),
    amount: '',
    project: '',
    paymentMethod: 'Cash',
    notes: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAll = async () => {
    const [vRes, eRes, pRes] = await Promise.all([
      api.get('/vehicles'),
      api.get('/vehicles/expenses/list'),
      api.get('/projects'),
    ]);
    setVehicles(vRes.data);
    setExpenses(eRes.data);
    setProjects(pRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    await api.post('/vehicles', vehForm);
    setVehModal(false);
    setVehForm({ vehicleNumber: '', vehicleType: 'Lorry', ownerType: 'Company', driverName: '' });
    loadAll();
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    await api.post('/vehicles/expenses', {
      ...expForm,
      amount: Number(expForm.amount),
      project: expForm.project || null,
      scope: expForm.project ? 'PROJECT' : 'COMPANY',
    });
    setExpModal(false);
    setExpForm({
      vehicleNumber: '',
      vehicleType: 'Lorry',
      expenseType: 'Diesel and petrol',
      date: toInputDate(),
      amount: '',
      project: '',
      paymentMethod: 'Cash',
      notes: '',
    });
    loadAll();
  };

  const handleDeleteExpense = async () => {
    if (!deleteTarget) return;
    await api.delete(`/vehicles/expenses/${deleteTarget._id}`);
    setDeleteTarget(null);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('expenses')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'expenses' ? 'bg-navy-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Vehicle Expenses
          </button>
          <button
            onClick={() => setTab('fleet')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === 'fleet' ? 'bg-navy-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Vehicle Fleet ({vehicles.length})
          </button>
        </div>

        <div className="flex gap-2">
          <button onClick={() => setVehModal(true)} className="btn-secondary">
            <Plus className="h-4 w-4" /> Add Vehicle
          </button>
          <button onClick={() => setExpModal(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Vehicle Expense
          </button>
        </div>
      </div>

      {tab === 'expenses' ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Vehicle</th>
                <th className="py-2 pr-4">Expense Type</th>
                <th className="py-2 pr-4">Project / Scope</th>
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4 text-right">Amount</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((ex) => (
                <tr key={ex._id}>
                  <td className="py-2.5 pr-4">{formatDate(ex.date)}</td>
                  <td className="py-2.5 pr-4 font-semibold text-navy-900">
                    {ex.vehicleNumber} <span className="text-xs font-normal text-slate-500">({ex.vehicleType})</span>
                  </td>
                  <td className="py-2.5 pr-4">{ex.expenseType}</td>
                  <td className="py-2.5 pr-4">{ex.project?.name || 'Company'}</td>
                  <td className="py-2.5 pr-4">{ex.paymentMethod}</td>
                  <td className="py-2.5 pr-4 text-right font-bold text-rose-600">{formatINR(ex.amount)}</td>
                  <td className="py-2.5 text-right">
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => setDeleteTarget(ex)}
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
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Vehicle Number</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Ownership</th>
                <th className="py-2 pr-4">Driver</th>
                <th className="py-2 text-right">Total Expense</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v._id}>
                  <td className="py-2.5 pr-4 font-bold text-navy-900">{v.vehicleNumber}</td>
                  <td className="py-2.5 pr-4">{v.vehicleType}</td>
                  <td className="py-2.5 pr-4">{v.ownerType}</td>
                  <td className="py-2.5 pr-4">{v.driverName || '-'}</td>
                  <td className="py-2.5 text-right font-semibold">{formatINR(v.totalExpense)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={vehModal} title="Register Vehicle" onClose={() => setVehModal(false)}>
        <form onSubmit={handleAddVehicle} className="space-y-3">
          <input
            required
            placeholder="Vehicle Number (e.g. TN01AB1234) *"
            className="input-field uppercase"
            value={vehForm.vehicleNumber}
            onChange={(e) => setVehForm({ ...vehForm, vehicleNumber: e.target.value })}
          />
          <select
            className="input-field"
            value={vehForm.vehicleType}
            onChange={(e) => setVehForm({ ...vehForm, vehicleType: e.target.value })}
          >
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            className="input-field"
            value={vehForm.ownerType}
            onChange={(e) => setVehForm({ ...vehForm, ownerType: e.target.value })}
          >
            <option value="Company">Company Owned</option>
            <option value="Rented">Rented</option>
          </select>
          <input
            placeholder="Driver Name"
            className="input-field"
            value={vehForm.driverName}
            onChange={(e) => setVehForm({ ...vehForm, driverName: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVehModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Vehicle</button>
          </div>
        </form>
      </Modal>

      <Modal open={expModal} title="Add Vehicle & Lorry Expense" onClose={() => setExpModal(false)}>
        <form onSubmit={handleAddExpense} className="space-y-3">
          <input
            required
            list="vehicle-numbers"
            placeholder="Vehicle Number *"
            className="input-field uppercase"
            value={expForm.vehicleNumber}
            onChange={(e) => {
              const match = vehicles.find((v) => v.vehicleNumber === e.target.value.toUpperCase());
              setExpForm({
                ...expForm,
                vehicleNumber: e.target.value,
                vehicleType: match ? match.vehicleType : expForm.vehicleType,
              });
            }}
          />
          <datalist id="vehicle-numbers">
            {vehicles.map((v) => <option key={v._id} value={v.vehicleNumber} />)}
          </datalist>

          <select
            className="input-field"
            value={expForm.vehicleType}
            onChange={(e) => setExpForm({ ...expForm, vehicleType: e.target.value })}
          >
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            className="input-field"
            value={expForm.expenseType}
            onChange={(e) => setExpForm({ ...expForm, expenseType: e.target.value })}
          >
            {VEHICLE_EXPENSE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              required
              className="input-field"
              value={expForm.date}
              onChange={(e) => setExpForm({ ...expForm, date: e.target.value })}
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="Amount (₹) *"
              className="input-field"
              value={expForm.amount}
              onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
            />
          </div>
          <select
            className="input-field"
            value={expForm.project}
            onChange={(e) => setExpForm({ ...expForm, project: e.target.value })}
          >
            <option value="">Company Expense (No Project)</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select
            className="input-field"
            value={expForm.paymentMethod}
            onChange={(e) => setExpForm({ ...expForm, paymentMethod: e.target.value })}
          >
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Expense</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Vehicle Expense"
        message="This will also remove the linked transaction from accounting. Continue?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteExpense}
      />
    </div>
  );
}
