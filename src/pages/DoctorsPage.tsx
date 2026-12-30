import { useEffect, useState } from 'react';
import { Plus, Phone, Mail, Stethoscope, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { Modal } from '../components/Modal.tsx';
import type { Consultation, Doctor, Resident, UserRole } from '../types.ts';

export function DoctorsPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [docModal, setDocModal] = useState(false);
  const [consultModal, setConsultModal] = useState(false);

  const [docForm, setDocForm] = useState({
    name: '',
    specialization: '',
    contactNumber: '',
    email: '',
    hospitalAffiliation: '',
  });
  const [consultForm, setConsultForm] = useState({
    doctorId: '',
    residentId: '',
    consultationDate: new Date().toISOString().slice(0, 10),
    summary: '',
    diagnosis: '',
    recommendations: '',
    followUpDate: '',
  });

  const isAdmin = role === 'admin';
  const canLogConsult = ['admin', 'doctor', 'nurse'].includes(role);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dResp, rResp, cResp] = await Promise.all([
        authFetch('/api/doctors'),
        authFetch('/api/residents'),
        authFetch('/api/consultations'),
      ]);
      const [dData, rData, cData] = await Promise.all([dResp.json(), rResp.json(), cResp.json()]);
      setDoctors((dData.doctors ?? []).filter((d: Doctor) => d.active));
      setResidents(rData.residents ?? []);
      setConsultations(cData.consultations ?? []);
    } catch {
      onToast('error', 'Failed to load doctor records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/doctors', {
        method: 'POST',
        body: JSON.stringify(docForm),
      });
      if (!resp.ok) throw new Error('Unable to add doctor.');
      onToast('success', 'Doctor added successfully.');
      setDocModal(false);
      setDocForm({ name: '', specialization: '', contactNumber: '', email: '', hospitalAffiliation: '' });
      await loadData();
    } catch {
      onToast('error', 'Only administrators can add doctors.');
    }
  };

  const handleSaveConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/consultations', {
        method: 'POST',
        body: JSON.stringify({
          ...consultForm,
          doctorId: Number(consultForm.doctorId),
          residentId: Number(consultForm.residentId),
          followUpDate: consultForm.followUpDate || null,
        }),
      });
      if (!resp.ok) throw new Error('Could not log consultation.');
      onToast('success', 'Consultation recorded.');
      setConsultModal(false);
      await loadData();
    } catch {
      onToast('error', 'Failed to record consultation.');
    }
  };

  const handleDeactivateDoctor = async (id: number) => {
    try {
      await authFetch(`/api/doctors/${id}`, { method: 'DELETE' });
      onToast('success', 'Doctor deactivated.');
      await loadData();
    } catch {
      onToast('error', 'Failed to deactivate doctor.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Doctor Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Physician directory, assigned resident counts, and medical consultation history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {canLogConsult && (
            <button
              onClick={() => {
                setConsultForm({
                  doctorId: doctors[0] ? String(doctors[0].id) : '',
                  residentId: residents[0] ? String(residents[0].id) : '',
                  consultationDate: new Date().toISOString().slice(0, 10),
                  summary: '',
                  diagnosis: '',
                  recommendations: '',
                  followUpDate: '',
                });
                setConsultModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              <Stethoscope className="w-4 h-4 text-sky-600" />
              <span>Log Consultation</span>
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setDocModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700"
            >
              <Plus className="w-4 h-4" />
              <span>Add Doctor</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {doctors.map((d) => {
            const assigned = residents.filter((r) => r.assignedDoctorId === d.id);
            return (
              <div key={d.id} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {d.avatarUrl ? (
                      <img
                        src={d.avatarUrl}
                        alt={d.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                        <Stethoscope className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="font-semibold text-slate-900 truncate">{d.name}</h2>
                      <p className="text-xs text-sky-700 font-medium truncate">{d.specialization}</p>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDeactivateDoctor(d.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      title="Deactivate doctor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {d.contactNumber}
                  </p>
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {d.email}
                  </p>
                  {d.hospitalAffiliation && <p className="text-slate-500">{d.hospitalAffiliation}</p>}
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-semibold text-slate-900 tabular-nums">{assigned.length}</span> assigned resident(s):{' '}
                  {assigned.length > 0 ? assigned.map((r) => r.fullName).join(', ') : 'None yet'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Consultation History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Medical Consultation History</h2>
        </div>
        {consultations.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No consultations recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="text-left font-medium px-6 py-3">Date</th>
                  <th className="text-left font-medium px-4 py-3">Doctor</th>
                  <th className="text-left font-medium px-4 py-3">Resident</th>
                  <th className="text-left font-medium px-4 py-3">Summary &amp; Diagnosis</th>
                  <th className="text-right font-medium px-6 py-3">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consultations.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-slate-600">{c.consultationDate}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">{c.doctorName}</td>
                    <td className="px-4 py-3.5 text-slate-800">{c.residentName}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-md">
                      <p className="font-medium text-slate-800">{c.diagnosis || c.summary}</p>
                      <p className="mt-0.5">{c.recommendations || c.summary}</p>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-slate-600">
                      {c.followUpDate || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={docModal} title="Add Doctor" onClose={() => setDocModal(false)} size="md">
        <form onSubmit={handleSaveDoctor} className="space-y-4">
          <input required placeholder="Full Name (e.g. Dr. Elena Gomez)" value={docForm.name} onChange={(e) => setDocForm({ ...docForm, name: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required placeholder="Specialization" value={docForm.specialization} onChange={(e) => setDocForm({ ...docForm, specialization: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required placeholder="Contact Number" value={docForm.contactNumber} onChange={(e) => setDocForm({ ...docForm, contactNumber: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required type="email" placeholder="Email Address" value={docForm.email} onChange={(e) => setDocForm({ ...docForm, email: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input placeholder="Hospital Affiliation (optional)" value={docForm.hospitalAffiliation} onChange={(e) => setDocForm({ ...docForm, hospitalAffiliation: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDocModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 rounded-xl">Save Doctor</button>
          </div>
        </form>
      </Modal>

      <Modal open={consultModal} title="Record Medical Consultation" onClose={() => setConsultModal(false)}>
        <form onSubmit={handleSaveConsult} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <select required value={consultForm.doctorId} onChange={(e) => setConsultForm({ ...consultForm, doctorId: e.target.value })} className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
              <option value="">Select Doctor</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select required value={consultForm.residentId} onChange={(e) => setConsultForm({ ...consultForm, residentId: e.target.value })} className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
              <option value="">Select Resident</option>
              {residents.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
            </select>
            <input type="date" required value={consultForm.consultationDate} onChange={(e) => setConsultForm({ ...consultForm, consultationDate: e.target.value })} className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            <input type="date" placeholder="Follow-up date" value={consultForm.followUpDate} onChange={(e) => setConsultForm({ ...consultForm, followUpDate: e.target.value })} className="px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          </div>
          <input placeholder="Diagnosis" value={consultForm.diagnosis} onChange={(e) => setConsultForm({ ...consultForm, diagnosis: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <textarea required rows={2} placeholder="Consultation Summary *" value={consultForm.summary} onChange={(e) => setConsultForm({ ...consultForm, summary: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <textarea rows={2} placeholder="Recommendations" value={consultForm.recommendations} onChange={(e) => setConsultForm({ ...consultForm, recommendations: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setConsultModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 rounded-xl">Save Consultation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
