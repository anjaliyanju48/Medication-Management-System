import { useEffect, useState } from 'react';
import { FileDown, Plus, Trash2, HeartHandshake } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { exportReportToPdf } from '../lib/pdfExport.ts';
import { Modal } from '../components/Modal.tsx';
import type { FamilyMemberLink, MedicationLog, Resident, ScheduleItem, UserRole } from '../types.ts';

interface LinkedPortalResident {
  resident: {
    id: number;
    residentCode: string;
    fullName: string;
    roomNumber: string;
    allergies: string | null;
    dietaryNotes: string | null;
    photoUrl: string | null;
    doctor: { id: number; name: string; specialization: string; contactNumber: string } | null;
  };
  adherenceRate: number;
  upcomingSchedules: ScheduleItem[];
  recentUpdates: MedicationLog[];
}

export function FamilyPortalPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [linked, setLinked] = useState<LinkedPortalResident[]>([]);
  const [links, setLinks] = useState<FamilyMemberLink[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    residentId: '',
    name: '',
    relationship: 'Daughter',
    email: '',
    phone: '',
    accessLevel: 'view_reports',
  });

  const isStaff = ['admin', 'nurse', 'doctor'].includes(role);
  const canManageLinks = ['admin', 'nurse'].includes(role);

  const loadData = async () => {
    setLoading(true);
    try {
      const portalResp = await authFetch('/api/family-portal');
      const portalData = await portalResp.json();
      setLinked(portalData.linkedResidents ?? []);

      if (isStaff) {
        const [fResp, rResp] = await Promise.all([
          authFetch('/api/family-members'),
          authFetch('/api/residents'),
        ]);
        const [fData, rData] = await Promise.all([fResp.json(), rResp.json()]);
        setLinks(fData.familyMembers ?? []);
        setResidents(rData.residents ?? []);
      }
    } catch {
      onToast('error', 'Failed to load family portal updates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/family-members', {
        method: 'POST',
        body: JSON.stringify({ ...form, residentId: Number(form.residentId) }),
      });
      if (!resp.ok) throw new Error('Failed to authorize family member.');
      onToast('success', 'Family member access granted.');
      setModalOpen(false);
      await loadData();
    } catch {
      onToast('error', 'Could not add family member link.');
    }
  };

  const handleRemoveLink = async (id: number) => {
    try {
      await authFetch(`/api/family-members/${id}`, { method: 'DELETE' });
      onToast('success', 'Family access revoked.');
      await loadData();
    } catch {
      onToast('error', 'Failed to remove access.');
    }
  };

  const handleDownloadSummary = (item: LinkedPortalResident) => {
    exportReportToPdf({
      title: `Family Care Summary — ${item.resident.fullName}`,
      subtitle: `Room ${item.resident.roomNumber}  |  Adherence Rate: ${item.adherenceRate}%`,
      filename: `medicare-family-summary-${item.resident.residentCode}.pdf`,
      columns: ['Date', 'Medicine', 'Dosage', 'Slot', 'Status', 'Staff Notes'],
      rows: item.recentUpdates.map((u) => [
        u.scheduledDate,
        u.medicineName,
        u.dosage,
        u.slot,
        u.status,
        u.notes || u.reason || '—',
      ]),
    });
    onToast('success', 'Resident family summary downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Family Member Portal
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Transparent medication updates, adherence summaries, and care schedules for authorized family members.
          </p>
        </div>
        {canManageLinks && (
          <button
            onClick={() => {
              setForm({
                residentId: residents[0] ? String(residents[0].id) : '',
                name: '',
                relationship: 'Daughter',
                email: '',
                phone: '',
                accessLevel: 'view_reports',
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700"
          >
            <Plus className="w-4 h-4" />
            <span>Authorize Family Member</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-60 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      ) : linked.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <HeartHandshake className="w-10 h-10 text-sky-400 mx-auto mb-3" />
          <p className="font-semibold text-slate-900">No linked residents found</p>
          <p className="text-sm text-slate-500 mt-1">
            Ask the facility administrator to link your email address to a resident profile.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {linked.map((entry) => (
            <div key={entry.resident.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-4">
                  {entry.resident.photoUrl ? (
                    <img
                      src={entry.resident.photoUrl}
                      alt={entry.resident.fullName}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover bg-slate-100 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <HeartHandshake className="w-6 h-6" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">{entry.resident.fullName}</h2>
                    <p className="text-xs text-slate-500">
                      Room {entry.resident.roomNumber} · Adherence rate:{' '}
                      <span className="font-mono font-semibold text-emerald-700">{entry.adherenceRate}%</span>
                    </p>
                    {entry.resident.doctor && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        Physician: {entry.resident.doctor.name} ({entry.resident.doctor.contactNumber})
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDownloadSummary(entry)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-100 rounded-xl hover:bg-sky-100 whitespace-nowrap"
                >
                  <FileDown className="w-4 h-4" />
                  Download Care Report
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Daily Medication Plan</h3>
                  <div className="divide-y divide-slate-100">
                    {entry.upcomingSchedules.map((s) => (
                      <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-slate-900">{s.medicineName} ({s.dosage})</p>
                          <p className="text-xs text-slate-500 capitalize">{s.slot} · {s.instructions || 'As prescribed'}</p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">{s.scheduledTime}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Medication Updates</h3>
                  <div className="divide-y divide-slate-100">
                    {entry.recentUpdates.slice(0, 6).map((u) => (
                      <div key={u.id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-slate-900">{u.medicineName} ({u.dosage})</p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {u.scheduledDate} · {u.slot}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold capitalize ${
                            u.status === 'administered'
                              ? 'text-emerald-700'
                              : u.status === 'missed'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {u.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isStaff && links.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Authorized Family Access Directory</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Family Member</th>
                  <th className="text-left font-medium px-4 py-3">Email</th>
                  <th className="text-left font-medium px-4 py-3">Resident</th>
                  <th className="text-left font-medium px-4 py-3">Access Level</th>
                  {canManageLinks && <th className="text-right font-medium px-6 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {links.map((l) => (
                  <tr key={l.id}>
                    <td className="px-6 py-3 font-medium text-slate-900">{l.name} ({l.relationship})</td>
                    <td className="px-4 py-3 text-slate-600">{l.email}</td>
                    <td className="px-4 py-3 text-slate-700">{l.residentName} · Room {l.residentRoom}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 capitalize">{l.accessLevel.replace('_', ' ')}</td>
                    {canManageLinks && (
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => handleRemoveLink(l.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Revoke access"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Authorize Family Member" onClose={() => setModalOpen(false)} size="md">
        <form onSubmit={handleAddLink} className="space-y-4">
          <select required value={form.residentId} onChange={(e) => setForm({ ...form, residentId: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
            <option value="">Select Resident</option>
            {residents.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
          </select>
          <input required placeholder="Family Member Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required placeholder="Relationship" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required type="email" placeholder="Google Account Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <select value={form.accessLevel} onChange={(e) => setForm({ ...form, accessLevel: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
            <option value="view_updates">View Daily Updates</option>
            <option value="view_reports">View Updates &amp; Reports</option>
            <option value="full_family">Full Family Access</option>
          </select>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 rounded-xl">Grant Access</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
