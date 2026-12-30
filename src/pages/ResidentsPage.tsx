import { useEffect, useState } from 'react';
import { Plus, Search, Eye, Edit2, Trash2, Phone, AlertCircle, User } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { Modal, ConfirmDialog } from '../components/Modal.tsx';
import type {
  Doctor,
  EmergencyContact,
  MedicationLog,
  Prescription,
  Resident,
  ScheduleItem,
  UserRole,
} from '../types.ts';

interface ResidentDetail {
  resident: Resident;
  emergencyContacts: EmergencyContact[];
  prescriptions: Prescription[];
  schedules: ScheduleItem[];
  medicationLogs: MedicationLog[];
}

const EMPTY_FORM = {
  residentCode: '',
  fullName: '',
  dateOfBirth: '1945-01-01',
  gender: 'Female',
  roomNumber: '',
  contactNumber: '',
  bloodGroup: '',
  medicalHistory: '',
  allergies: '',
  dietaryNotes: '',
  emergencyNotes: '',
  assignedDoctorId: '',
  emergencyContactName: '',
  emergencyContactRelation: 'Family',
  emergencyContactPhone: '',
};

export function ResidentsPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [residents, setResidents] = useState<Resident[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Resident | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<ResidentDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<Resident | null>(null);

  const canWrite = ['admin', 'nurse', 'doctor'].includes(role);
  const canDelete = role === 'admin';

  const loadData = async () => {
    setLoading(true);
    try {
      const [resResp, docResp] = await Promise.all([
        authFetch('/api/residents'),
        authFetch('/api/doctors'),
      ]);
      const resData = await resResp.json();
      const docData = await docResp.json();
      setResidents(resData.residents ?? []);
      setDoctors(docData.doctors ?? []);
    } catch {
      onToast('error', 'Failed to load resident records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdd = () => {
    setEditing(null);
    const nextNum = 1001 + residents.length;
    setForm({ ...EMPTY_FORM, residentCode: `RES-${nextNum}` });
    setModalOpen(true);
  };

  const openEdit = (r: Resident) => {
    setEditing(r);
    setForm({
      residentCode: r.residentCode,
      fullName: r.fullName,
      dateOfBirth: r.dateOfBirth,
      gender: r.gender,
      roomNumber: r.roomNumber,
      contactNumber: r.contactNumber ?? '',
      bloodGroup: r.bloodGroup ?? '',
      medicalHistory: r.medicalHistory ?? '',
      allergies: r.allergies ?? '',
      dietaryNotes: r.dietaryNotes ?? '',
      emergencyNotes: r.emergencyNotes ?? '',
      assignedDoctorId: r.assignedDoctorId ? String(r.assignedDoctorId) : '',
      emergencyContactName: '',
      emergencyContactRelation: 'Family',
      emergencyContactPhone: '',
    });
    setModalOpen(true);
  };

  const openProfile = async (r: Resident) => {
    try {
      const resp = await authFetch(`/api/residents/${r.id}`);
      if (!resp.ok) throw new Error('Unable to load resident profile.');
      const data = (await resp.json()) as ResidentDetail;
      setDetail(data);
      setDetailOpen(true);
    } catch {
      onToast('error', 'Failed to open resident profile.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        assignedDoctorId: form.assignedDoctorId ? Number(form.assignedDoctorId) : null,
      };
      const resp = await authFetch(
        editing ? `/api/residents/${editing.id}` : '/api/residents',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Save failed.');
      onToast('success', editing ? 'Resident profile updated.' : 'Resident added successfully.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save resident.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      const resp = await authFetch(`/api/residents/${deactivateTarget.id}`, {
        method: 'DELETE',
      });
      if (!resp.ok) throw new Error('Could not deactivate resident.');
      onToast('success', `${deactivateTarget.fullName} has been deactivated.`);
      setDeactivateTarget(null);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Deactivation failed.');
    }
  };

  const filtered = residents.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.residentCode.toLowerCase().includes(q) ||
      r.roomNumber.toLowerCase().includes(q) ||
      (r.allergies ?? '').toLowerCase().includes(q)
    );
  });

  const calcAge = (dob: string) => {
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) return '—';
    const diff = Date.now() - d.getTime();
    return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Resident Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View care profiles, medical histories, allergies, assigned physicians, and medication logs.
          </p>
        </div>
        {canWrite && (
          <button
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Resident</span>
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, resident ID, room, or allergy..."
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">No residents found</p>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search or add a new resident.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="text-left font-medium px-6 py-3.5">Resident</th>
                  <th className="text-left font-medium px-4 py-3.5">ID / Room</th>
                  <th className="text-left font-medium px-4 py-3.5">Age / Gender</th>
                  <th className="text-left font-medium px-4 py-3.5">Allergies</th>
                  <th className="text-left font-medium px-4 py-3.5">Assigned Doctor</th>
                  <th className="text-right font-medium px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        {r.photoUrl ? (
                          <img
                            src={r.photoUrl}
                            alt={r.fullName}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full object-cover shrink-0 bg-slate-100"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{r.fullName}</p>
                          <p className="text-xs text-slate-500 tabular-nums">{r.contactNumber || 'No phone on file'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      <div>{r.residentCode}</div>
                      <div className="text-slate-500">Room {r.roomNumber}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 tabular-nums">
                      {calcAge(r.dateOfBirth)} yrs · {r.gender}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {r.allergies && !r.allergies.toLowerCase().includes('no known') ? (
                        <span className="text-red-700 font-medium">{r.allergies}</span>
                      ) : (
                        <span className="text-slate-500">{r.allergies || 'None noted'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {r.assignedDoctorName || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openProfile(r)}
                          className="p-2 rounded-lg text-sky-700 hover:bg-sky-50 transition-colors"
                          title="View profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canWrite && (
                          <button
                            onClick={() => openEdit(r)}
                            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                            title="Edit resident"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => setDeactivateTarget(r)}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                            title="Deactivate resident"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Resident Details' : 'Add New Resident'}
        subtitle="Maintain accurate contact, medical history, allergy, and doctor details."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Resident ID *</label>
              <input
                required
                value={form.residentCode}
                onChange={(e) => setForm({ ...form, residentCode: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth *</label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Room Number *</label>
              <input
                required
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                placeholder="e.g. 104-A"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Number</label>
              <input
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Blood Group</label>
              <input
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                placeholder="e.g. A+, O-"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Doctor</label>
              <select
                value={form.assignedDoctorId}
                onChange={(e) => setForm({ ...form, assignedDoctorId: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              >
                <option value="">Select doctor</option>
                {doctors.filter((d) => d.active).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Allergies</label>
            <input
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              placeholder="e.g. Penicillin, Aspirin, or No known drug allergies"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Medical History</label>
            <textarea
              rows={2}
              value={form.medicalHistory}
              onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dietary Notes</label>
              <input
                value={form.dietaryNotes}
                onChange={(e) => setForm({ ...form, dietaryNotes: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Care Notes</label>
              <input
                value={form.emergencyNotes}
                onChange={(e) => setForm({ ...form, emergencyNotes: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>
          </div>

          {!editing && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700 mb-3">
                Primary Emergency Contact (Optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="Contact Name"
                  value={form.emergencyContactName}
                  onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                  className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
                <input
                  placeholder="Relationship"
                  value={form.emergencyContactRelation}
                  onChange={(e) => setForm({ ...form, emergencyContactRelation: e.target.value })}
                  className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
                <input
                  placeholder="Phone Number"
                  value={form.emergencyContactPhone}
                  onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                  className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:bg-sky-400"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Resident'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Resident Profile Detail Modal */}
      <Modal
        open={detailOpen}
        title={detail?.resident.fullName ?? 'Resident Profile'}
        subtitle={
          detail
            ? `${detail.resident.residentCode} · Room ${detail.resident.roomNumber} · ${calcAge(detail.resident.dateOfBirth)} yrs`
            : undefined
        }
        onClose={() => setDetailOpen(false)}
        size="xl"
      >
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
              <div className="space-y-3 text-sm">
                <p>
                  <span className="text-slate-500">Assigned Doctor:</span>{' '}
                  <span className="font-semibold text-slate-900">
                    {detail.resident.assignedDoctorName || 'Unassigned'}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Blood Group:</span>{' '}
                  <span className="font-mono font-medium">{detail.resident.bloodGroup || '—'}</span>
                </p>
                <p>
                  <span className="text-slate-500">Medical History:</span>{' '}
                  <span className="text-slate-800">{detail.resident.medicalHistory || 'None recorded'}</span>
                </p>
                <p>
                  <span className="text-slate-500">Dietary Notes:</span>{' '}
                  <span className="text-slate-800">{detail.resident.dietaryNotes || 'Standard diet'}</span>
                </p>
              </div>
              <div className="space-y-3">
                {detail.resident.allergies && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-sm text-red-900 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-xs">Allergies</p>
                      <p className="mt-0.5">{detail.resident.allergies}</p>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Emergency Contacts</p>
                  {detail.emergencyContacts.length === 0 ? (
                    <p className="text-xs text-slate-500">No emergency contacts recorded.</p>
                  ) : (
                    detail.emergencyContacts.map((ec) => (
                      <div key={ec.id} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0">
                        <div>
                          <span className="font-medium text-slate-900">{ec.name}</span>
                          <span className="text-slate-500"> · {ec.relationship}</span>
                        </div>
                        <a href={`tel:${ec.phone}`} className="inline-flex items-center gap-1.5 text-sky-700 font-mono text-xs hover:underline">
                          <Phone className="w-3.5 h-3.5" />
                          {ec.phone}
                        </a>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Individual Medication History ({detail.medicationLogs.length})
              </h3>
              {detail.medicationLogs.length === 0 ? (
                <p className="text-sm text-slate-500">No medication administration logs yet.</p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="text-left font-medium px-4 py-2.5">Date</th>
                        <th className="text-left font-medium px-4 py-2.5">Medicine</th>
                        <th className="text-left font-medium px-4 py-2.5">Slot</th>
                        <th className="text-left font-medium px-4 py-2.5">Staff</th>
                        <th className="text-right font-medium px-4 py-2.5">Outcome</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.medicationLogs.slice(0, 15).map((l) => (
                        <tr key={l.id}>
                          <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700">{l.scheduledDate}</td>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {l.medicineName} ({l.dosage})
                          </td>
                          <td className="px-4 py-2.5 capitalize text-slate-600">{l.slot}</td>
                          <td className="px-4 py-2.5 text-slate-600">{l.staffName}</td>
                          <td
                            className={`px-4 py-2.5 text-right capitalize font-semibold ${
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
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Deactivate Resident Record"
        description={`Are you sure you want to deactivate ${deactivateTarget?.fullName}? Historical medication logs remain preserved for compliance.`}
        confirmLabel="Deactivate"
        destructive
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
