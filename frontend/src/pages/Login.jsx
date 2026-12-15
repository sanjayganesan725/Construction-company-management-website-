import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HardHat, ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    companyName: 'Construction Pro Manager',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/auth/status')
      .then((res) => setNeedsSetup(res.data.needsSetup))
      .catch(() => setNeedsSetup(false))
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/auth/setup' : '/auth/login';
      const payload = needsSetup
        ? form
        : { email: form.email, password: form.password };
      const res = await api.post(endpoint, payload);
      loginSuccess(res.data.token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-900 text-white">
        Loading Construction Pro Manager...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-navy-800 bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent-500 text-white shadow-lg">
            {needsSetup ? <ShieldCheck className="h-6 w-6" /> : <HardHat className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-bold text-navy-900">Construction Pro Manager</h1>
          <p className="mt-1 text-sm text-slate-500">
            {needsSetup
              ? 'First-Run Setup: Create your Admin account'
              : 'Sign in to your company accounting portal'}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {needsSetup && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  className="input-field"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Admin Full Name
                </label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="e.g. Rajesh Kumar"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              className="input-field"
              placeholder="admin@company.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="input-field"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting
              ? 'Please wait...'
              : needsSetup
              ? 'Create Admin & Launch'
              : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
