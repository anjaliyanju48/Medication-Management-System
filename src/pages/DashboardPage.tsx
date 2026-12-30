import { useEffect, useState } from 'react';
import {
  Users,
  Pill,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  PackageMinus,
  Clock,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { authFetch } from '../lib/firebase.ts';
import type { DashboardSummary, NavPage } from '../types.ts';

function statusTextTone(status: string): { label: string; className: string } {
  switch (status) {
    case 'administered':
      return { label: 'Administered', className: 'text-emerald-700 font-semibold' };
    case 'missed':
      return { label: 'Missed', className: 'text-red-700 font-semibold' };
    case 'delayed':
      return { label: 'Delayed', className: 'text-amber-700 font-semibold' };
    case 'held':
      return { label: 'Held', className: 'text-slate-700 font-semibold' };
    default:
      return { label: status, className: 'text-slate-600' };
  }
}

export function DashboardPage({
  onNavigate,
  onUnreadCount,
}: {
  onNavigate: (page: NavPage) => void;
  onUnreadCount: (count: number) => void;
}) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/dashboard');
      if (!res.ok) throw new Error('Unable to load dashboard summary.');
      const json = (await res.json()) as DashboardSummary;
      setData(json);
      onUnreadCount(json.stats.unreadNotifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200/70 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-6 text-red-800">
        <p className="font-semibold">Unable to load dashboard data</p>
        <p className="text-sm mt-1 text-red-700">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 px-4 py-2 text-sm font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const { stats } = data;
  const totalTodayDone = stats.completedToday + stats.missedToday + stats.delayedToday + stats.heldToday;
  const adherencePct =
    totalTodayDone > 0 ? Math.round((stats.completedToday / totalTodayDone) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Daily Care Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Today&apos;s adherence: {adherencePct}%</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => onNavigate('tracking')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 transition-colors whitespace-nowrap"
          >
            <span>Record Dose</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('residents')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-sky-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Total Residents</span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalResidents}
          </p>
          <p className="mt-1 text-xs text-slate-500">Active care profiles</p>
        </button>

        <button
          onClick={() => onNavigate('medicines')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-sky-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Total Medicines</span>
            <Pill className="w-5 h-5 text-sky-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalMedicines}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.lowStockCount} low stock · {stats.expiringSoonCount + stats.expiredCount} expiry attention
          </p>
        </button>

        <button
          onClick={() => onNavigate('schedule')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-emerald-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Today&apos;s Schedule</span>
            <CalendarClock className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.todayScheduled}
          </p>
          <p className="mt-1 text-xs text-emerald-700 font-medium">
            {stats.completedToday} completed · {stats.pendingToday} remaining
          </p>
        </button>

        <button
          onClick={() => onNavigate('notifications')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-300 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">Missed &amp; Alerts</span>
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {stats.missedToday}
          </p>
          <p className="mt-1 text-xs text-amber-700 font-medium">
            {stats.unreadNotifications} unread alerts · {stats.pendingPrescriptions} rx pending
          </p>
        </button>
      </div>

      {/* Secondary Status Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <div className="flex items-center gap-3 pt-1 lg:pt-0">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Completed Today</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {stats.completedToday}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 pt-3 lg:pt-0 lg:pl-5">
          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Delayed / Held</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {stats.delayedToday + stats.heldToday}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 pt-3 lg:pt-0 lg:pl-5">
          <PackageMinus className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Low-Stock Items</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {stats.lowStockCount}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 pt-3 lg:pt-0 lg:pl-5">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Expiring / Expired</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {stats.expiringSoonCount} / {stats.expiredCount}
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                7-Day Medication Adherence
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily counts by administration outcome
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap"
            >
              Open full reports
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.adherenceSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.06)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="administered" name="Administered" stackId="a" fill="#16a34a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" stackId="a" fill="#d97706" />
                <Bar dataKey="held" name="Held" stackId="a" fill="#64748b" />
                <Bar dataKey="missed" name="Missed" stackId="a" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Schedule by Shift Slot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active daily medication rounds
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.slotDistribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="slot" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Scheduled Doses" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Activities + Urgent Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Medication Activity</h2>
            <button
              onClick={() => onNavigate('tracking')}
              className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap"
            >
              View full log
            </button>
          </div>
          {data.recentLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No medication events recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr>
                    <th className="text-left font-medium px-6 py-3">Resident</th>
                    <th className="text-left font-medium px-4 py-3">Medicine</th>
                    <th className="text-left font-medium px-4 py-3">Slot</th>
                    <th className="text-left font-medium px-4 py-3">Staff</th>
                    <th className="text-right font-medium px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentLogs.map((log) => {
                    const st = statusTextTone(log.status);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-3 font-medium text-slate-900">{log.residentName}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {log.medicineName} <span className="text-slate-400">· {log.dosage}</span>
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-600">{log.slot}</td>
                        <td className="px-4 py-3 text-slate-600">{log.staffName}</td>
                        <td className={`px-6 py-3 text-right ${st.className}`}>{st.label}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Attention Needed</h2>
            <button
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap"
            >
              Manage alerts
            </button>
          </div>
          {data.urgentAlerts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-emerald-700 py-8">
              All alerts are reviewed. Operations are running smoothly.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.urgentAlerts.map((alert) => (
                <div key={alert.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        alert.severity === 'critical'
                          ? 'text-red-700'
                          : alert.severity === 'warning'
                            ? 'text-amber-700'
                            : 'text-sky-700'
                      }`}
                    >
                      {alert.type.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    </span>
                    <span className="text-slate-400 tabular-nums">
                      {new Date(alert.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-1">{alert.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{alert.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
