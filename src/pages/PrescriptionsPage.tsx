import { useEffect, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  Trash2,
  Search,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { Modal } from '../components/Modal.tsx';
import type { Doctor, Medicine, Prescription, Resident, UserRole } from '../types.ts';

export function PrescriptionsPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [items, setItems] = useState<Prescription[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    residentId: '',
    doctorId: '',
    medicineId: '',
    medicineName: '',
    dosage: '',
    frequency: 'Once daily (Morning)',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    specialInstructions: '',
    documentName: '',
    documentMimeType: '',
    documentData: '',
  });

  const canCreate = ['admin', 'nurse', 'doctor'].includes(role);
  const canApprove = ['admin', 'doctor'].includes(role);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rxResp, resResp, docResp, medResp] = await Promise.all([
        authFetch('/api/prescriptions'),
        authFetch('/api/residents'),
        authFetch('/api/doctors'),
        authFetch('/api/medicines'),
      ]);
      const [rxData, resData, docData, medData] = await Promise.all([
        rxResp.json(),
        resResp.json(),
        docResp.json(),
        medResp.json(),
      ]);
      setItems(rxData.prescriptions ?? []);
      setResidents(resData.residents ?? []);
      setDoctors(docData.doctors ?? []);
      setMedicines(medData.medicines ?? []);
    } catch {
      onToast('error', 'Failed to load prescriptions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4_000_000) {
      onToast('error', 'File size must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        documentName: file.name,
        documentMimeType: file.type || 'application/octet-stream',
        documentData: String(reader.result),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const resp = await authFetch('/api/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          residentId: Number(form.residentId),
          doctorId: Number(form.doctorId),
          medicineId: form.medicineId ? Number(form.medicineId) : null,
          medicineName: form.medicineName,
          dosage: form.dosage,
          frequency: form.frequency,
          startDate: form.startDate,
          endDate: form.endDate || null,
          specialInstructions: form.specialInstructions || null,
          documentName: form.documentName || null,
          documentMimeType: form.documentMimeType || null,
          documentData: form.documentData || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not create prescription.');
      onToast('success', 'Prescription saved successfully.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: number, status: 'approved' | 'rejected' | 'completed') => {
    try {
      const resp = await authFetch(`/api/prescriptions/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Action denied.');
      onToast('success', `Prescription marked ${status}.`);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDownload = async (rx: Prescription) => {
    try {
      const resp = await authFetch(`/api/prescriptions/${rx.id}/document`);
      const data = await resp.json();
      if (!resp.ok || !data.documentData) throw new Error('Document unavailable.');
      const link = document.createElement('a');
      link.href = data.documentData;
      link.download = data.documentName || `prescription-${rx.id}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      onToast('error', 'Failed to download prescription document.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const resp = await authFetch(`/api/prescriptions/${id}`, { method: 'DELETE' });
      if (!resp.ok) throw new Error('Delete failed.');
      onToast('success', 'Prescription deleted.');
      await loadData();
    } catch {
      onToast('error', 'Only doctors or administrators can delete prescriptions.');
    }
  };

  const filtered = items.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    const q = search.toLowerCase();
    return (
      (p.residentName ?? '').toLowerCase().includes(q) ||
      p.medicineName.toLowerCase().includes(q) ||
      (p.doctorName ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Prescription Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload documents, assign doctor prescriptions, and manage medical approvals.
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => {
              setForm({
                residentId: residents[0] ? String(residents[0].id) : '',
                doctorId: doctors[0] ? String(doctors[0].id) : '',
                medicineId: '',
                medicineName: '',
                dosage: '',
                frequency: 'Once daily (Morning)',
                startDate: new Date().toISOString().slice(0, 10),
                endDate: '',
                specialInstructions: '',
                documentName: '',
                documentMimeType: '',
                documentData: '',
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Prescription</span>
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search resident, medicine, or doctor..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          {['all', 'pending', 'approved', 'rejected', 'completed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap ${
                statusFilter === st ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No prescriptions found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs">
                <tr>
                  <th className="text-left font-medium px-6 py-3.5">Resident</th>
                  <th className="text-left font-medium px-4 py-3.5">Medicine &amp; Dosage</th>
                  <th className="text-left font-medium px-4 py-3.5">Prescribing Doctor</th>
                  <th className="text-left font-medium px-4 py-3.5">Period</th>
                  <th className="text-left font-medium px-4 py-3.5">Status</th>
                  <th className="text-right font-medium px-6 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rx) => (
                  <tr key={rx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{rx.residentName}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {rx.medicineName} <span className="text-slate-500 font-normal">· {rx.dosage}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {rx.frequency}
                        {rx.specialInstructions ? ` · ${rx.specialInstructions}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{rx.doctorName}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                      {rx.startDate} {rx.endDate ? `to ${rx.endDate}` : '(ongoing)'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs font-semibold capitalize ${
                          rx.status === 'approved'
                            ? 'text-emerald-700'
                            : rx.status === 'pending'
                              ? 'text-amber-700'
                              : rx.status === 'rejected'
                                ? 'text-red-700'
                                : 'text-slate-600'
                        }`}
                      >
                        {rx.status}
                      </span>
                      {rx.approvedByName && (
                        <p className="text-[11px] text-slate-400">by {rx.approvedByName}</p>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {rx.hasDocument && (
                          <button
                            onClick={() => handleDownload(rx)}
                            className="p-2 rounded-lg text-sky-700 hover:bg-sky-50"
                            title="Download prescription file"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        {canApprove && rx.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(rx.id, 'approved')}
                              className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50"
                              title="Approve prescription"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(rx.id, 'rejected')}
                              className="p-2 rounded-lg text-red-700 hover:bg-red-50"
                              title="Reject prescription"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {canApprove && (
                          <button
                            onClick={() => handleDelete(rx.id)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete prescription"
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

      <Modal
        open={modalOpen}
        title="Add New Prescription"
        subtitle={
          role === 'doctor'
            ? 'Prescriptions submitted by a physician are approved immediately.'
            : 'Submitted prescriptions wait for authorized doctor or administrator approval.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Doctor *</label>
              <select
                required
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Select doctor</option>
                {doctors.filter((d) => d.active).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select from Inventory</label>
              <select
                value={form.medicineId}
                onChange={(e) => {
                  const id = e.target.value;
                  const med = medicines.find((m) => String(m.id) === id);
                  setForm({
                    ...form,
                    medicineId: id,
                    medicineName: med ? med.name : form.medicineName,
                    dosage: med?.strength ? `${med.strength} (1 ${med.dosageForm.toLowerCase()})` : form.dosage,
                  });
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="">Or type custom medicine below</option>
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.strength ? `(${m.strength})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Medicine Name *</label>
              <input
                required
                value={form.medicineName}
                onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dosage *</label>
              <input
                required
                placeholder="e.g. 5 mg (1 tablet)"
                value={form.dosage}
                onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Frequency *</label>
              <input
                required
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Special Instructions</label>
            <textarea
              rows={2}
              value={form.specialInstructions}
              onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Upload Prescription Document (PDF/Image)</label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 rounded-xl text-sm text-slate-600 hover:border-sky-400 cursor-pointer">
              <Upload className="w-4 h-4 text-sky-600" />
              <span>{form.documentName || 'Attach scanned prescription (max 4 MB)'}</span>
              <input type="file" accept=".pdf,image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:bg-sky-400">
              {saving ? 'Saving...' : 'Save Prescription'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
