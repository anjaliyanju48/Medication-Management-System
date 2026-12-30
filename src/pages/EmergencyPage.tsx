import { useEffect, useState } from 'react';
import { Phone, ShieldAlert, AlertTriangle, Plus, BellRing, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { Modal } from '../components/Modal.tsx';
import type { EmergencyContact, Resident, UserRole } from '../types.ts';

export function EmergencyPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactModal, setContactModal] = useState(false);
  const [alertModal, setAlertModal] = useState(false);

  const [contactForm, setContactForm] = useState({
    residentId: '',
    name: '',
    relationship: '',
    phone: '',
    alternatePhone: '',
    email: '',
    isPrimary: true,
    notes: '',
  });
  const [alertForm, setAlertForm] = useState({
    residentId: '',
    title: 'Urgent Medical Assistance Requested',
    message: '',
  });

  const canManage = ['admin', 'nurse', 'doctor'].includes(role);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cResp, rResp] = await Promise.all([
        authFetch('/api/emergency-contacts'),
        authFetch('/api/residents'),
      ]);
      const [cData, rData] = await Promise.all([cResp.json(), rResp.json()]);
      setContacts(cData.contacts ?? []);
      setResidents(rData.residents ?? []);
    } catch {
      onToast('error', 'Failed to load emergency directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/emergency-contacts', {
        method: 'POST',
        body: JSON.stringify({
          ...contactForm,
          residentId: Number(contactForm.residentId),
        }),
      });
      if (!resp.ok) throw new Error('Unable to save contact.');
      onToast('success', 'Emergency contact saved.');
      setContactModal(false);
      await loadData();
    } catch {
      onToast('error', 'Failed to add emergency contact.');
    }
  };

  const handleTriggerAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await authFetch('/api/emergency/alert', {
        method: 'POST',
        body: JSON.stringify({
          residentId: Number(alertForm.residentId),
          title: alertForm.title,
          message: alertForm.message,
        }),
      });
      if (!resp.ok) throw new Error('Alert dispatch failed.');
      onToast('success', 'Emergency notification sent to all authorized staff.');
      setAlertModal(false);
      setAlertForm({ residentId: '', title: 'Urgent Medical Assistance Requested', message: '' });
    } catch {
      onToast('error', 'Failed to dispatch emergency notification.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await authFetch(`/api/emergency-contacts/${id}`, { method: 'DELETE' });
      onToast('success', 'Emergency contact removed.');
      await loadData();
    } catch {
      onToast('error', 'Failed to remove contact.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Emergency Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quick emergency contacts, critical allergy alerts, and instant staff notification dispatch.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {canManage && (
            <button
              onClick={() => {
                setContactForm({
                  residentId: residents[0] ? String(residents[0].id) : '',
                  name: '',
                  relationship: '',
                  phone: '',
                  alternatePhone: '',
                  email: '',
                  isPrimary: true,
                  notes: '',
                });
                setContactModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" />
              <span>Add Contact</span>
            </button>
          )}
          <button
            onClick={() => {
              setAlertForm({
                residentId: residents[0] ? String(residents[0].id) : '',
                title: 'Urgent Medical Assistance Requested',
                message: '',
              });
              setAlertModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700"
          >
            <BellRing className="w-4 h-4" />
            <span>Send Emergency Alert</span>
          </button>
        </div>
      </div>

      {/* Allergy & Critical Notes Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))
        ) : (
          residents.map((r) => {
            const resContacts = contacts.filter((c) => c.residentId === r.id);
            const hasAllergy = r.allergies && !r.allergies.toLowerCase().includes('no known');
            return (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-slate-900">{r.fullName}</h2>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {r.residentCode} · Room {r.roomNumber} · Blood {r.bloodGroup || '—'}
                      </p>
                    </div>
                    <ShieldAlert className={`w-5 h-5 shrink-0 ${hasAllergy ? 'text-red-600' : 'text-slate-300'}`} />
                  </div>

                  {hasAllergy && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Known Allergy</p>
                        <p className="mt-0.5">{r.allergies}</p>
                      </div>
                    </div>
                  )}

                  {r.emergencyNotes && (
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Care Note:</span> {r.emergencyNotes}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500">Emergency Contacts</p>
                  {resContacts.length === 0 ? (
                    <p className="text-xs text-slate-400">No contact on file.</p>
                  ) : (
                    resContacts.map((ec) => (
                      <div key={ec.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 truncate">
                          <span className="font-semibold text-slate-900">{ec.name}</span>
                          <span className="text-slate-500"> · {ec.relationship}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`tel:${ec.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 font-mono font-semibold hover:bg-sky-100"
                          >
                            <Phone className="w-3 h-3" />
                            {ec.phone}
                          </a>
                          {canManage && (
                            <button
                              onClick={() => handleDelete(ec.id)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title="Remove contact"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal open={contactModal} title="Add Emergency Contact" onClose={() => setContactModal(false)} size="md">
        <form onSubmit={handleAddContact} className="space-y-4">
          <select required value={contactForm.residentId} onChange={(e) => setContactForm({ ...contactForm, residentId: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
            <option value="">Select Resident</option>
            {residents.map((r) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
          </select>
          <input required placeholder="Full Name" value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required placeholder="Relationship (e.g. Son, Daughter)" value={contactForm.relationship} onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input required placeholder="Primary Phone Number" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <input placeholder="Email (optional)" type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setContactModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 rounded-xl">Save Contact</button>
          </div>
        </form>
      </Modal>

      <Modal open={alertModal} title="Dispatch Emergency Notification" subtitle="Broadcast an urgent critical alert to all authorized medical and care staff." onClose={() => setAlertModal(false)} size="md">
        <form onSubmit={handleTriggerAlert} className="space-y-4">
          <select required value={alertForm.residentId} onChange={(e) => setAlertForm({ ...alertForm, residentId: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
            <option value="">Select Resident</option>
            {residents.map((r) => <option key={r.id} value={r.id}>{r.fullName} (Room {r.roomNumber})</option>)}
          </select>
          <input required value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <textarea required rows={3} placeholder="Describe the emergency situation and room location..." value={alertForm.message} onChange={(e) => setAlertForm({ ...alertForm, message: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAlertModal(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-xl">Cancel</button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-red-600 rounded-xl hover:bg-red-700">Send Critical Alert</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
