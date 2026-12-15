import { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Calendar,
  AlertCircle,
  Building2,
  HardHat,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import api from '../utils/api';
import { formatINR, formatDate } from '../utils/format';

function StatCard({ title, value, subtitle, icon: Icon, accentClass = 'bg-navy-900 text-white' }) {
  return (
    <div className="card flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-1.5 truncate text-xl font-bold text-navy-900 sm:text-2xl">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accentClass}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading dashboard...</div>;
  }

  if (!data) {
    return <div className="py-12 text-center text-sm text-red-600">Failed to load dashboard.</div>;
  }

  return (
    <div className="space-y-6">
      {/* Primary Financial KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Company Income"
          value={formatINR(data.totalCompanyIncome)}
          subtitle={`Net Profit: ${formatINR(data.netProfit)}`}
          icon={TrendingUp}
          accentClass="bg-emerald-500 text-white"
        />
        <StatCard
          title="Total Company Expenses"
          value={formatINR(data.totalCompanyExpenses)}
          subtitle="All settled cash/bank outflows"
          icon={TrendingDown}
          accentClass="bg-rose-500 text-white"
        />
        <StatCard
          title="Available Cash Balance"
          value={formatINR(data.availableCashBalance)}
          subtitle="Opening + Income - Expenses"
          icon={Wallet}
          accentClass="bg-navy-900 text-white"
        />
        <StatCard
          title="Total Outstanding"
          value={formatINR(data.totalOutstandingPayments)}
          subtitle={`Receivable: ${formatINR(data.customerOutstanding)} | Payable: ${formatINR(data.totalOutstandingPayables)}`}
          icon={AlertCircle}
          accentClass="bg-accent-500 text-white"
        />
      </div>

      {/* Daily, Weekly, Monthly & Operations KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Today's Expenses"
          value={formatINR(data.todayExpenses)}
          icon={Calendar}
          accentClass="bg-amber-500/15 text-amber-600"
        />
        <StatCard
          title="Weekly Expenses"
          value={formatINR(data.weeklyExpenses)}
          icon={Calendar}
          accentClass="bg-orange-500/15 text-orange-600"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatINR(data.monthlyExpenses)}
          icon={Calendar}
          accentClass="bg-indigo-500/15 text-indigo-600"
        />
        <StatCard
          title="Active Projects"
          value={data.totalActiveProjects}
          icon={Building2}
          accentClass="bg-navy-900/10 text-navy-900"
        />
        <StatCard
          title="Total Labourers"
          value={data.totalLabourers}
          icon={HardHat}
          accentClass="bg-accent-500/15 text-accent-600"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-4 text-base font-bold text-navy-900">Monthly Profit & Loss</h2>
          <div className="h-72 w-full">
            {data.monthlyPnL?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyPnL}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No monthly transactions recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-4 text-base font-bold text-navy-900">Project-wise Income vs Expense</h2>
          <div className="h-72 w-full">
            {data.projectWiseChart?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.projectWiseChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="projectName" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                Create a project and add transactions to view project analytics.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-navy-900">Recent Transactions</h2>
          <span className="text-xs text-slate-500">Latest 10 entries</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Project / Scope</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Description</th>
                <th className="py-2.5 pr-4">Method</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentTransactions?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                data.recentTransactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap py-2.5 pr-4 text-slate-600">
                      {formatDate(tx.date)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-navy-900">
                      {tx.project?.name || 'Company'}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{tx.category}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{tx.description}</td>
                    <td className="py-2.5 pr-4 text-slate-500">{tx.paymentMethod}</td>
                    <td className="whitespace-nowrap py-2.5 text-right font-semibold">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          tx.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'INCOME' ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {formatINR(tx.amount)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
