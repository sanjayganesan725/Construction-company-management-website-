import { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import api from '../utils/api';
import { formatINR, formatDate } from '../utils/format';
import { exportToPDF, exportToExcel } from '../utils/exportReports';
import { useAuth } from '../context/AuthContext';

const REPORT_OPTIONS = [
  { id: 'daily', label: 'Daily Expense Report' },
  { id: 'weekly', label: 'Weekly Expense Report' },
  { id: 'monthly', label: 'Monthly Expense Report' },
  { id: 'annual', label: 'Annual Financial Report' },
  { id: 'labour', label: 'Labour Salary Report' },
  { id: 'vehicle', label: 'Vehicle Expense Report' },
  { id: 'material', label: 'Material Purchase Report' },
  { id: 'project-pnl', label: 'Project Profit & Loss Report' },
  { id: 'supplier', label: 'Supplier Payment Report' },
  { id: 'customer', label: 'Customer Outstanding Report' },
];

export default function Reports() {
  const { settings } = useAuth();
  const [reportType, setReportType] = useState('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [project, setProject] = useState('');
  const [projects, setProjects] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/projects').then((res) => setProjects(res.data));
  }, []);

  const fetchReport = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (project) params.set('project', project);
    api
      .get(`/reports/${reportType}?${params.toString()}`)
      .then((res) => setReportData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReport();
  }, [reportType]);

  const buildTableConfig = () => {
    const rows = reportData?.rows || [];
    switch (reportType) {
      case 'daily':
      case 'weekly':
      case 'monthly':
      case 'annual':
        return {
          columns: [
            { header: 'Date', key: 'dateFmt' },
            { header: 'Type', key: 'type' },
            { header: 'Category', key: 'category' },
            { header: 'Project', key: 'projName' },
            { header: 'Description', key: 'description' },
            { header: 'Amount', key: 'amountFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            dateFmt: formatDate(r.date),
            projName: r.project?.name || 'Company',
            amountFmt: formatINR(r.amount),
          })),
        };
      case 'labour':
        return {
          columns: [
            { header: 'Date', key: 'dateFmt' },
            { header: 'Worker', key: 'workerName' },
            { header: 'Type', key: 'type' },
            { header: 'Gross', key: 'grossFmt' },
            { header: 'Adv Deducted', key: 'advFmt' },
            { header: 'Net Paid', key: 'netFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            dateFmt: formatDate(r.date),
            workerName: r.labourer?.name || '-',
            grossFmt: formatINR(r.grossWage),
            advFmt: formatINR(r.advanceDeducted),
            netFmt: formatINR(r.netPaid),
          })),
        };
      case 'vehicle':
        return {
          columns: [
            { header: 'Date', key: 'dateFmt' },
            { header: 'Vehicle', key: 'vehicleNumber' },
            { header: 'Type', key: 'vehicleType' },
            { header: 'Expense', key: 'expenseType' },
            { header: 'Project', key: 'projName' },
            { header: 'Amount', key: 'amountFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            dateFmt: formatDate(r.date),
            projName: r.project?.name || 'Company',
            amountFmt: formatINR(r.amount),
          })),
        };
      case 'material':
        return {
          columns: [
            { header: 'Date', key: 'dateFmt' },
            { header: 'Material', key: 'materialCategory' },
            { header: 'Supplier', key: 'supplierName' },
            { header: 'Total', key: 'totalFmt' },
            { header: 'Paid', key: 'paidFmt' },
            { header: 'Balance', key: 'balFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            dateFmt: formatDate(r.date),
            totalFmt: formatINR(r.totalAmount),
            paidFmt: formatINR(r.paidAmount),
            balFmt: formatINR(r.balanceAmount),
          })),
        };
      case 'project-pnl':
        return {
          columns: [
            { header: 'Project', key: 'name' },
            { header: 'Status', key: 'status' },
            { header: 'Contract', key: 'contractFmt' },
            { header: 'Income', key: 'incFmt' },
            { header: 'Expenses', key: 'expFmt' },
            { header: 'Profit/Loss', key: 'pnlFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            contractFmt: formatINR(r.contractAmount),
            incFmt: formatINR(r.income),
            expFmt: formatINR(r.expenses),
            pnlFmt: formatINR(r.profitOrLoss),
          })),
        };
      case 'supplier':
        return {
          columns: [
            { header: 'Supplier', key: 'name' },
            { header: 'Phone', key: 'phone' },
            { header: 'Purchased', key: 'purchFmt' },
            { header: 'Paid', key: 'paidFmt' },
            { header: 'Balance Due', key: 'balFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            purchFmt: formatINR(r.totalPurchased),
            paidFmt: formatINR(r.totalPaid),
            balFmt: formatINR(r.balanceDue),
          })),
        };
      case 'customer':
        return {
          columns: [
            { header: 'Customer', key: 'name' },
            { header: 'Phone', key: 'phone' },
            { header: 'Contract', key: 'contFmt' },
            { header: 'Paid', key: 'paidFmt' },
            { header: 'Outstanding', key: 'outFmt' },
          ],
          rows: rows.map((r) => ({
            ...r,
            contFmt: formatINR(r.totalContract),
            paidFmt: formatINR(r.totalPaid),
            outFmt: formatINR(r.outstandingBalance),
          })),
        };
      default:
        return { columns: [], rows: [] };
    }
  };

  const { columns, rows } = buildTableConfig();
  const activeTitle = REPORT_OPTIONS.find((o) => o.id === reportType)?.label || 'Report';

  return (
    <div className="space-y-6">
      <div className="card grid grid-cols-1 gap-3 sm:grid-cols-5">
        <select className="input-field" value={reportType} onChange={(e) => setReportType(e.target.value)}>
          {REPORT_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <input type="date" className="input-field" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" className="input-field" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        <select className="input-field" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
        <button onClick={fetchReport} className="btn-navy">Apply Filter</button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-navy-900">{activeTitle}</h2>
        <div className="flex gap-2">
          <button
            onClick={() => exportToPDF({ title: activeTitle, companyName: settings?.companyName, columns, rows })}
            className="btn-primary"
          >
            <FileDown className="h-4 w-4" /> Download PDF
          </button>
          <button
            onClick={() => exportToExcel({ title: activeTitle, columns, rows })}
            className="btn-secondary"
          >
            <FileSpreadsheet className="h-4 w-4" /> Download Excel
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Generating report...</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No records found for this report.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                {columns.map((c) => <th key={c.key} className="py-2 pr-4">{c.header}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r, idx) => (
                <tr key={r._id || idx}>
                  {columns.map((c) => <td key={c.key} className="py-2.5 pr-4">{r[c.key]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
