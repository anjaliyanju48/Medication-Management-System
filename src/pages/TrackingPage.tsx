import { useEffect, useState } from 'react';
import { ClipboardCheck, Search } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { MedicationLog, ScheduleItem } from '../types.ts';

export function TrackingPage({
  defaultStaffName,
  onToast,
}: {
  defaultStaffName: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [today] = useState(new Date().toISOString().slice(0, 10));
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [logs, setLogs] = useState<MedicationLog[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [status, setStatus] = useState<'administered' | 'missed' | 'delayed' | 'held'>('administered');
  const [staffName, setStaffName] = useState(defaultStaffName);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [sResp, lResp] = await Promise.all([
        authFetch(`/api/schedules?date=${today}`),
        authFetch('/api/medication-logs'),
      ]);
      const [sData, lData] = await Promise.all([sResp.json(), lResp.json()]);
      const schedList = (sData.schedules ?? []) as ScheduleItem[];
      setSchedules(schedList);
      setLogs(lData.logs ?? []);
      const firstPending = schedList.find((s) => !s.todayLog);
      if (firstPending && !selectedScheduleId) {
        setSelectedScheduleId(String(firstPending.id));
      }
    } catch {
      onToast('error', 'Failed to load medication tracking data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sched = schedules.find((s) => String(s.id) === selectedScheduleId);
    if (!sched) {
      onToast('error', 'Please select a scheduled medication.');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await authFetch('/api/medication-logs', {
        method: 'POST',
        body: JSON.stringify({
          scheduleId: sched.id,
          residentId: sched.residentId,
          medicineId: sched.medicineId,
          medicineName: sched.medicineName,
          dosage: sched.dosage,
          scheduledDate: today,
          slot: sched.slot,
          status,
          staffName,
          reason: reason || null,
          notes: notes || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not record medication log.');
      onToast('success', `Recorded ${sched.medicineName} as ${status} for ${sched.residentName}.`);
      setReason('');
      setNotes('');
      setSelectedScheduleId('');
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save log.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredLogs = logs.filter((l) => {
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    const q = search.toLowerCase();
    return (
      (l.residentName ?? '').toLowerCase().includes(q) ||
      l.medicineName.toLowerCase().includes(q) ||
      l.staffName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Medication Administration Tracking
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Log doses as administered, missed, delayed, or held. Duplicate entries for the same dose and day are automatically blocked.
        </p>
      </div>

      {/* Log Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
          <ClipboardCheck className="w-5 h-5 text-emerald-600" />
          <span>Record Today&apos;s Dose ({today})</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Scheduled Medication *
            </label>
            <select
              required
              value={selectedScheduleId}
              onChange={(e) => setSelectedScheduleId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="">Select scheduled dose...</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.slot.toUpperCase()} {s.scheduledTime}] {s.residentName} — {s.medicineName} ({s.dosage})
                  {s.todayLog ? ` — ALREADY LOGGED (${s.todayLog.status})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Outcome Status *</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="administered">Administered</option>
              <option value="delayed">Delayed</option>
              <option value="held">Held</option>
              <option value="missed">Missed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Staff Member Name *</label>
            <input
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason {status !== 'administered' ? '(recommended)' : '(optional)'}
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Vitals held, delayed meal, resident asleep"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Clinical Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional observation or BP reading"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:bg-emerald-400"
          >
            {submitting ? 'Saving Record...' : 'Save Administration Record'}
          </button>
        </div>
      </form>

      {/* History Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resident, medicine, or staff..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
          />
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          {['all', 'administered', 'missed', 'delayed', 'held'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize whitespace-nowrap ${
                statusFilter === st ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="text-left font-medium px-6 py-3.5">Date</th>
                  <th className="text-left font-medium px-4 py-3.5">Resident</th>
                  <th className="text-left font-medium px-4 py-3.5">Medicine</th>
                  <th className="text-left font-medium px-4 py-3.5">Slot</th>
                  <th className="text-left font-medium px-4 py-3.5">Staff Member</th>
                  <th className="text-left font-medium px-4 py-3.5">Notes / Reason</th>
                  <th className="text-right font-medium px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-600">
                      {l.scheduledDate}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{l.residentName}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {l.medicineName} <span className="text-slate-400">· {l.dosage}</span>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600">{l.slot}</td>
                    <td className="px-4 py-3 text-slate-700">{l.staffName}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">
                      {l.reason || l.notes || '—'}
                    </td>
                    <td
                      className={`px-6 py-3 text-right capitalize font-semibold ${
                        l.status === 'administered'
                          ? 'text-emerald-700'
                          : l.status === 'missed'
                            ? 'text-red-700'
                            : l.status === 'delayed'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                      }`}
                    >
                      {l.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
