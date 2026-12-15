import { useEffect, useState } from 'react';
import { Save, Download, Upload, UserPlus, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Settings() {
  const { user, settings, refreshSettings } = useAuth();
  const [form, setForm] = useState({
    companyName: '',
    address: '',
    gstNumber: '',
    phone: '',
    email: '',
    openingCashBalance: 0,
  });
  const [logoFile, setLogoFile] = useState(null);
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        companyName: settings.companyName || '',
        address: settings.address || '',
        gstNumber: settings.gstNumber || '',
        phone: settings.phone || '',
        email: settings.email || '',
        openingCashBalance: settings.openingCashBalance || 0,
      });
    }
    if (user?.role === 'admin') {
      api.get('/auth/users').then((res) => setUsers(res.data));
    }
  }, [settings, user]);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (logoFile) fd.append('logo', logoFile);
    await api.put('/settings', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    await refreshSettings();
    setMessage('Company settings updated successfully.');
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    await api.post('/auth/users', newUser);
    setNewUser({ name: '', email: '', password: '', role: 'staff' });
    const res = await api.get('/auth/users');
    setUsers(res.data);
    setMessage('Staff user created.');
  };

  const handleDeleteUser = async (id) => {
    await api.delete(`/auth/users/${id}`);
    setUsers(users.filter((u) => u._id !== id));
  };

  const handleBackupDownload = async () => {
    const res = await api.get('/settings/backup');
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `construction-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await api.post('/settings/restore', JSON.parse(text));
    setMessage('Backup restored successfully.');
  };

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {user?.role === 'admin' ? (
        <>
          <form onSubmit={handleSaveCompany} className="card space-y-4">
            <h2 className="text-base font-bold text-navy-900">Company Profile & GST</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Company Name</label>
                <input className="input-field" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">GST Number</label>
                <input className="input-field" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Phone</label>
                <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Opening Cash Balance (₹)</label>
                <input type="number" step="0.01" className="input-field" value={form.openingCashBalance} onChange={(e) => setForm({ ...form, openingCashBalance: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Address</label>
                <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Company Logo (PNG/JPG)</label>
                <input type="file" accept=".png,.jpg,.jpeg,.webp" className="text-xs" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
              </div>
            </div>
            <button type="submit" className="btn-primary">
              <Save className="h-4 w-4" /> Save Settings
            </button>
          </form>

          <div className="card space-y-4">
            <h2 className="text-base font-bold text-navy-900">User & Staff Access Management</h2>
            <form onSubmit={handleCreateUser} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <input required placeholder="Name" className="input-field" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
              <input required type="email" placeholder="Email" className="input-field" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
              <input required type="password" minLength={6} placeholder="Password" className="input-field" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
              <select className="input-field" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" className="btn-navy">
                <UserPlus className="h-4 w-4" /> Add User
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {users.map((u) => (
                <div key={u._id} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <span className="font-semibold text-navy-900">{u.name}</span>{' '}
                    <span className="text-slate-500">({u.email})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize">{u.role}</span>
                    {u._id !== user._id && (
                      <button onClick={() => handleDeleteUser(u._id)} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Database Backup & Restore</h2>
              <p className="text-xs text-slate-500">Export all company data as JSON or restore from a previous backup</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={handleBackupDownload} className="btn-navy">
                <Download className="h-4 w-4" /> Download Backup (JSON)
              </button>
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" /> Restore JSON
                <input type="file" accept=".json" className="hidden" onChange={handleRestore} />
              </label>
            </div>
          </div>
        </>
      ) : (
        <div className="card text-sm text-slate-600">
          Logged in as <strong>{user?.name}</strong> ({user?.email}) — Staff Role. Contact your Admin to modify company settings or backups.
        </div>
      )}
    </div>
  );
}
