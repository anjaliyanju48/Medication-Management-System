import { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { authFetch } from '../lib/firebase.ts';
import { exportReportToPdf } from '../lib/pdfExport.ts';
import type { MedicationLog, Medicine } from '../types.ts';

interface StockReportItem extends Medicine {
  isLowStock: boolean;
  daysUntilExpiry: number;
  expiryStatus: 'expired' | 'expiring_soon' | 'ok';
}

interface ReportResponse {
  range: string;
  startDate: string;
  endDate: string;
  statusBreakdown: { administered: number; missed: number; delayed: number; held: number };
  timeline: Array<{ date: string; label: string; administered: number; missed: number; delayed: number; held: number }>;
  logs: Array<MedicationLog & { roomNumber?: string }>;
  stockReport: StockReportItem[];
}

export function ReportsPage({
  onToast,
}: {
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [reportTab, setReportTab] = useState<'adherence' | 'missed' | 'stock' | 'expiry'>('adherence');
  const [data, setData] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async (r = range) => {
    setLoading(true);
    try {
      const resp = await authFetch(`/api/reports?range=${r}`);
      if (!resp.ok) throw new Error('Failed to load report.');
      setData((await resp.json()) as ReportResponse);
    } catch {
      onToast('error', 'Unable to generate report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(range);
  }, [range]);

  const handleExportPdf = () => {
    if (!data) return;

    if (reportTab === 'stock' || reportTab === 'expiry') {
      const items =
        reportTab === 'expiry'
          ? data.stockReport.filter((m) => m.expiryStatus !== 'ok')
          : data.stockReport;
      exportReportToPdf({
        title: reportTab === 'expiry' ? 'Medicine Expiry Report' : 'Medicine Stock Report',
        subtitle: `Inventory snapshot as of ${data.endDate}`,
        filename: `medicare-${reportTab}-report-${data.endDate}.pdf`,
        columns: ['Medicine', 'Category', 'Batch', 'Stock', 'Threshold', 'Expiry Date', 'Status'],
        rows: items.map((m) => [
          `${m.name} ${m.strength || ''}`.trim(),
          m.category,
          m.batchNumber,
          `${m.stockQuantity} ${m.unit}`,
          m.lowStockThreshold,
          m.expiryDate,
          m.expiryStatus === 'expired'
            ? 'Expired'
            : m.expiryStatus === 'expiring_soon'
              ? `Expiring (${m.daysUntilExpiry}d)`
              : m.isLowStock
                ? 'Low Stock'
                : 'Healthy',
        ]),
      });
    } else {
      const filteredLogs =
        reportTab === 'missed'
          ? data.logs.filter((l) => l.status === 'missed')
          : data.logs;
      const total = data.logs.length;
      const rate = total > 0 ? Math.round((data.statusBreakdown.administered / total) * 100) : 100;
      exportReportToPdf({
        title:
          reportTab === 'missed'
            ? `Missed Medication Report (${range})`
            : `Medication Adherence Report (${range})`,
        subtitle: `Period: ${data.startDate} to ${data.endDate}`,
        filename: `medicare-${reportTab}-${range}-${data.endDate}.pdf`,
        summaryLines: [
          `Total Records: ${total}  |  Administered: ${data.statusBreakdown.administered} (${rate}%)  |  Missed: ${data.statusBreakdown.missed}  |  Delayed: ${data.statusBreakdown.delayed}  |  Held: ${data.statusBreakdown.held}`,
        ],
        columns: ['Date', 'Resident', 'Medicine', 'Dosage', 'Slot', 'Status', 'Staff', 'Reason/Notes'],
        rows: filteredLogs.map((l) => [
          l.scheduledDate,
          l.residentName || 'Resident',
          l.medicineName,
          l.dosage,
          l.slot,
          l.status,
          l.staffName,
          l.reason || l.notes || '—',
        ]),
      });
    }

    onToast('success', 'PDF report exported successfully.');
  };

  const pieData = data
    ? [
        { name: 'Administered', value: data.statusBreakdown.administered, color: '#16a34a' },
        { name: 'Delayed', value: data.statusBreakdown.delayed, color: '#d97706' },
        { name: 'Held', value: data.statusBreakdown.held, color: '#64748b' },
        { name: 'Missed', value: data.statusBreakdown.missed, color: '#dc2626' },
      ].filter((x) => x.value > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Reports and Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Medication adherence analysis, missed dose audits, stock levels, expiry reports, and PDF exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize ${
                  range === r ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportPdf}
            disabled={!data}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:bg-slate-300"
          >
            <FileDown className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
        {[
          { id: 'adherence', label: 'Adherence Summary' },
          { id: 'missed', label: 'Missed Medication' },
          { id: 'stock', label: 'Medicine Stock' },
          { id: 'expiry', label: 'Expiry Report' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setReportTab(t.id as typeof reportTab)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              reportTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : (
        <>
          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-base font-semibold text-slate-900">Outcome Distribution</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {data.startDate} to {data.endDate}
              </p>
              <div className="h-64 w-full mt-2">
                {pieData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No records in this timeframe.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={2}>
                        {pieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-base font-semibold text-slate-900">Adherence Trend</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Completed, delayed, held, and missed doses over time
              </p>
              <div className="h-64 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.timeline} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="administered" name="Administered" stackId="s" fill="#16a34a" />
                    <Bar dataKey="delayed" name="Delayed" stackId="s" fill="#d97706" />
                    <Bar dataKey="held" name="Held" stackId="s" fill="#64748b" />
                    <Bar dataKey="missed" name="Missed" stackId="s" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Data Table matching active tab */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 font-semibold text-slate-900 text-sm">
              {reportTab === 'adherence' && `Resident-wise Medication Logs (${data.logs.length})`}
              {reportTab === 'missed' && `Missed Medication Events (${data.logs.filter((l) => l.status === 'missed').length})`}
              {reportTab === 'stock' && `Complete Medicine Stock Report (${data.stockReport.length})`}
              {reportTab === 'expiry' && `Medicines Requiring Expiry Attention (${data.stockReport.filter((m) => m.expiryStatus !== 'ok').length})`}
            </div>
            <div className="overflow-x-auto">
              {reportTab === 'stock' || reportTab === 'expiry' ? (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Medicine</th>
                      <th className="text-left font-medium px-4 py-3">Batch</th>
                      <th className="text-right font-medium px-4 py-3">Quantity</th>
                      <th className="text-left font-medium px-4 py-3">Expiry Date</th>
                      <th className="text-right font-medium px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(reportTab === 'expiry'
                      ? data.stockReport.filter((m) => m.expiryStatus !== 'ok')
                      : data.stockReport
                    ).map((m) => (
                      <tr key={m.id}>
                        <td className="px-6 py-3 font-medium text-slate-900">{m.name} {m.strength || ''}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.batchNumber}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">{m.stockQuantity} {m.unit}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700">{m.expiryDate}</td>
                        <td
                          className={`px-6 py-3 text-right text-xs font-semibold ${
                            m.expiryStatus === 'expired'
                              ? 'text-red-700'
                              : m.expiryStatus === 'expiring_soon' || m.isLowStock
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {m.expiryStatus === 'expired'
                            ? 'Expired'
                            : m.expiryStatus === 'expiring_soon'
                              ? `Expiring (${m.daysUntilExpiry}d)`
                              : m.isLowStock
                                ? 'Low Stock'
                                : 'Healthy'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Date</th>
                      <th className="text-left font-medium px-4 py-3">Resident</th>
                      <th className="text-left font-medium px-4 py-3">Medicine</th>
                      <th className="text-left font-medium px-4 py-3">Staff</th>
                      <th className="text-right font-medium px-6 py-3">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(reportTab === 'missed'
                      ? data.logs.filter((l) => l.status === 'missed')
                      : data.logs
                    ).map((l) => (
                      <tr key={l.id}>
                        <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-600">{l.scheduledDate}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{l.residentName}</td>
                        <td className="px-4 py-3 text-slate-700">{l.medicineName} · {l.dosage}</td>
                        <td className="px-4 py-3 text-slate-600">{l.staffName}</td>
                        <td
                          className={`px-6 py-3 text-right capitalize font-semibold ${
                            l.status === 'administered'
                              ? 'text-emerald-700'
                              : l.status === 'missed'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {l.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
