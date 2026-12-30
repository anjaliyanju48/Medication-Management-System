import { useEffect, useState } from 'react';
import {
  Plus,
  Volume2,
  CheckCircle2,
  Trash2,
  Sun,
  Sunset,
  Moon,
  Clock,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { speakReminder } from '../lib/voice.ts';
import { Modal } from '../components/Modal.tsx';
import type { Medicine, Resident, ScheduleItem, UserRole } from '../types.ts';

const SLOTS: Array<{ id: ScheduleItem['slot']; label: string; timeRange: string; icon: typeof Sun }> = [
  { id: 'morning', label: 'Morning', timeRange: '06:00 – 11:59', icon: Sun },
  { id: 'afternoon', label: 'Afternoon', timeRange: '12:00 – 16:59', icon: Clock },
  { id: 'evening', label: 'Evening', timeRange: '17:00 – 20:29', icon: Sunset },
  { id: 'night', label: 'Night', timeRange: '20:30 – 23:59', icon: Moon },
];

export function SchedulePage({
  role,
  staffName,
  onToast,
}: {
  role: UserRole;
  staffName: string;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    residentId: '',
    medicineId: '',
    medicineName: '',
    dosage: '',
    slot: 'morning' as ScheduleItem['slot'],
    scheduledTime: '08:00',
    instructions: '',
  });

  const canManage = ['admin', 'nurse', 'doctor'].includes(role);
  const canLog = ['admin', 'nurse', 'caretaker', 'doctor'].includes(role);

  const loadData = async (dateVal = selectedDate) => {
    setLoading(true);
    try {
      const [sResp, rResp, mResp] = await Promise.all([
        authFetch(`/api/schedules?date=${dateVal}`),
        authFetch('/api/residents'),
        authFetch('/api/medicines'),
      ]);
      const [sData, rData, mData] = await Promise.all([
        sResp.json(),
        rResp.json(),
        mResp.json(),
      ]);
      setSchedules(sData.schedules ?? []);
      setResidents(rData.residents ?? []);
      setMedicines(mData.medicines ?? []);
    } catch {
      onToast('error', 'Failed to load medication schedule.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const resp = await authFetch('/api/schedules', {
        method: 'POST',
        body: JSON.stringify({
          residentId: Number(form.residentId),
          medicineId: form.medicineId ? Number(form.medicineId) : null,
          medicineName: form.medicineName,
          dosage: form.dosage,
          slot: form.slot,
          scheduledTime: form.scheduledTime,
          instructions: form.instructions || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not save schedule.');
      onToast('success', 'Medication schedule added.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAdminister = async (item: ScheduleItem) => {
    try {
      const resp = await authFetch('/api/medication-logs', {
        method: 'POST',
        body: JSON.stringify({
          scheduleId: item.id,
          residentId: item.residentId,
          medicineId: item.medicineId,
          medicineName: item.medicineName,
          dosage: item.dosage,
          scheduledDate: selectedDate,
          slot: item.slot,
          status: 'administered',
          staffName,
          notes: 'Administered from daily schedule view.',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not log dose.');
      onToast('success', `${item.medicineName} recorded for ${item.residentName}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to log dose.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await authFetch(`/api/schedules/${id}`, { method: 'DELETE' });
      onToast('success', 'Schedule removed.');
      await loadData();
    } catch {
      onToast('error', 'Failed to remove schedule.');
    }
  };

  const handleSpeak = (item: ScheduleItem) => {
    const ok = speakReminder(
      `Medication reminder for ${item.residentName}, Room ${item.residentRoom}. At ${item.scheduledTime}, please administer ${item.medicineName}, ${item.dosage}. ${item.instructions || ''}`,
      { enabled: true, rate: 0.94, pitch: 1 },
    );
    if (!ok) {
      onToast('info', 'Voice reminders are not supported by this browser.');
    } else {
      onToast('info', `Speaking reminder for ${item.residentName}.`);
    }
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const base = new Date(`${selectedDate}T12:00:00`);
    const day = base.getDay();
    base.setDate(base.getDate() - day + i);
    return base;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Medication Schedule
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Morning, afternoon, evening, and night medication rounds with voice reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
            <button
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                viewMode === 'daily' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              Daily View
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                viewMode === 'weekly' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
              }`}
            >
              Weekly View
            </button>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl"
          />
          {canManage && (
            <button
              onClick={() => {
                setForm({
                  residentId: residents[0] ? String(residents[0].id) : '',
                  medicineId: '',
                  medicineName: '',
                  dosage: '',
                  slot: 'morning',
                  scheduledTime: '08:00',
                  instructions: '',
                });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Assign Medicine</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : viewMode === 'daily' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SLOTS.map((slotMeta) => {
            const Icon = slotMeta.icon;
            const slotItems = schedules.filter((s) => s.slot === slotMeta.id);
            return (
              <div key={slotMeta.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">{slotMeta.label}</h2>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">{slotMeta.timeRange}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {slotItems.length} dose(s)
                  </span>
                </div>

                <div className="divide-y divide-slate-100 flex-1">
                  {slotItems.length === 0 ? (
                    <p className="p-6 text-sm text-slate-400 text-center">No doses scheduled.</p>
                  ) : (
                    slotItems.map((item) => {
                      const logged = item.todayLog;
                      return (
                        <div key={item.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                              <span className="text-sky-700 font-semibold">{item.scheduledTime}</span>
                              <span aria-hidden="true">·</span>
                              <span>Room {item.residentRoom}</span>
                            </div>
                            <p className="font-semibold text-slate-900 mt-0.5">{item.residentName}</p>
                            <p className="text-sm text-slate-700">
                              {item.medicineName} <span className="text-slate-400">· {item.dosage}</span>
                            </p>
                            {item.instructions && (
                              <p className="text-xs text-slate-500 mt-0.5">{item.instructions}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => handleSpeak(item)}
                              className="p-2 rounded-lg text-sky-700 hover:bg-sky-50 transition-colors"
                              title="Speak voice reminder"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            {logged ? (
                              <span
                                className={`text-xs font-semibold capitalize px-2.5 py-1.5 rounded-lg ${
                                  logged.status === 'administered'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : logged.status === 'missed'
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {logged.status}
                              </span>
                            ) : (
                              canLog && (
                                <button
                                  onClick={() => handleQuickAdminister(item)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 whitespace-nowrap"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Mark Given
                                </button>
                              )
                            )}
                            {canManage && (
                              <button
                                onClick={() => handleDelete(item.id)}
                                className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Remove from schedule"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Weekly Calendar View */
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <div className="grid grid-cols-7 min-w-[900px] divide-x divide-slate-100">
            {weekDays.map((day) => {
              const iso = day.toISOString().slice(0, 10);
              const isSelected = iso === selectedDate;
              return (
                <div key={iso} className="flex flex-col">
                  <button
                    onClick={() => {
                      setSelectedDate(iso);
                      setViewMode('daily');
                    }}
                    className={`p-3 border-b border-slate-100 text-center transition-colors ${
                      isSelected ? 'bg-sky-50 text-sky-800' : 'hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-medium text-slate-500">
                      {day.toLocaleDateString('en-US', { weekday: 'short' })}
                    </p>
                    <p className="font-mono text-base font-bold mt-0.5 tabular-nums">
                      {day.getDate()}
                    </p>
                  </button>
                  <div className="p-2.5 space-y-2 min-h-[260px]">
                    {schedules.map((s) => (
                      <div key={`${iso}-${s.id}`} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                        <p className="font-mono font-semibold text-sky-700">{s.scheduledTime}</p>
                        <p className="font-medium text-slate-900 truncate">{s.residentName}</p>
                        <p className="text-slate-600 truncate">
                          {s.medicineName} · {s.dosage}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Assign Medication to Schedule" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Resident *</label>
              <select
                required
                value={form.residentId}
                onChange={(e) => setForm({ ...form, residentId: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Select resident</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} (Room {r.roomNumber})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Inventory Medicine</label>
              <select
                value={form.medicineId}
                onChange={(e) => {
                  const id = e.target.value;
                  const med = medicines.find((m) => String(m.id) === id);
                  setForm({
                    ...form,
                    medicineId: id,
                    medicineName: med ? med.name : form.medicineName,
                    dosage: med?.strength || form.dosage,
                  });
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Or type custom medicine</option>
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.strength ? `(${m.strength})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Medicine Name *</label>
              <input required value={form.medicineName} onChange={(e) => setForm({ ...form, medicineName: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dosage *</label>
              <input required value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="e.g. 5 mg" className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Schedule Slot *</label>
              <select
                value={form.slot}
                onChange={(e) => setForm({ ...form, slot: e.target.value as ScheduleItem['slot'] })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="night">Night</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Time (HH:MM) *</label>
              <input type="time" required value={form.scheduledTime} onChange={(e) => setForm({ ...form, scheduledTime: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
            <textarea rows={2} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700">
              {saving ? 'Saving...' : 'Add to Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
