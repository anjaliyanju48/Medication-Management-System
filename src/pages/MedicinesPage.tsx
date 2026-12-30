import { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ScanSearch,
  Upload,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { Modal, ConfirmDialog } from '../components/Modal.tsx';
import type { AiIdentification, Medicine, UserRole } from '../types.ts';

const EMPTY_MED = {
  name: '',
  category: 'Antihypertensive',
  description: '',
  dosageForm: 'Tablet',
  strength: '',
  stockQuantity: 50,
  lowStockThreshold: 20,
  unit: 'tablets',
  expiryDate: '',
  batchNumber: '',
  supplierName: '',
  supplierContact: '',
  storageInstructions: '',
};

function getExpiryMeta(expiryDate: string) {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const exp = new Date(`${expiryDate}T00:00:00`);
  const daysLeft = Math.ceil((exp.getTime() - midnight.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { state: 'expired' as const, label: `Expired (${Math.abs(daysLeft)}d ago)`, className: 'text-red-700 font-semibold' };
  if (daysLeft <= 30) return { state: 'expiring' as const, label: `Expires in ${daysLeft}d`, className: 'text-amber-700 font-semibold' };
  return { state: 'ok' as const, label: expiryDate, className: 'text-slate-700' };
}

export function MedicinesPage({
  role,
  onToast,
}: {
  role: UserRole;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [tab, setTab] = useState<'inventory' | 'ai'>('inventory');
  const [filter, setFilter] = useState<'all' | 'low_stock' | 'expiring'>('all');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [form, setForm] = useState(EMPTY_MED);
  const [saving, setSaving] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<Medicine | null>(null);

  // AI Medicine Identification state
  const [aiHistory, setAiHistory] = useState<AiIdentification[]>([]);
  const [aiPreview, setAiPreview] = useState<string | null>(null);
  const [aiBase64, setAiBase64] = useState<string | null>(null);
  const [aiMime, setAiMime] = useState<string>('image/jpeg');
  const [aiNotes, setAiNotes] = useState('');
  const [identifying, setIdentifying] = useState(false);

  const canWrite = ['admin', 'nurse', 'doctor'].includes(role);
  const canDelete = role === 'admin';

  const loadData = async () => {
    setLoading(true);
    try {
      const [medResp, aiResp] = await Promise.all([
        authFetch('/api/medicines'),
        authFetch('/api/ai/identifications'),
      ]);
      const medData = await medResp.json();
      const aiData = await aiResp.json();
      setMedicines(medData.medicines ?? []);
      setAiHistory(aiData.identifications ?? []);
    } catch {
      onToast('error', 'Failed to load medicines inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const resp = await authFetch(
        editing ? `/api/medicines/${editing.id}` : '/api/medicines',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(form),
        },
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not save medicine.');
      onToast('success', editing ? 'Medicine updated.' : 'Medicine added to inventory.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      const resp = await authFetch(`/api/medicines/${deactivateTarget.id}`, {
        method: 'DELETE',
      });
      if (!resp.ok) throw new Error('Unable to deactivate medicine.');
      onToast('success', `${deactivateTarget.name} deactivated.`);
      setDeactivateTarget(null);
      await loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to deactivate.');
    }
  };

  const handleScanAlerts = async () => {
    try {
      const resp = await authFetch('/api/notifications/scan-alerts', { method: 'POST' });
      const data = await resp.json();
      onToast(
        'info',
        data.createdCount > 0
          ? `Smart expiry & stock scan generated ${data.createdCount} new alert(s).`
          : 'All expiry and stock alerts are already up to date.',
      );
    } catch {
      onToast('error', 'Alert scan failed.');
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      onToast('error', 'Please select a PNG, JPEG, or WebP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setAiPreview(dataUrl);
      setAiMime(file.type);
      setAiBase64(dataUrl.split(',')[1] ?? null);
    };
    reader.readAsDataURL(file);
  };

  const handleIdentify = async () => {
    if (!aiBase64) return;
    setIdentifying(true);
    try {
      const resp = await authFetch('/api/ai/identify-medicine', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: aiBase64,
          mimeType: aiMime,
          notes: aiNotes,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Identification failed.');
      onToast('success', 'Analysis complete. Please perform mandatory human verification.');
      setAiHistory((prev) => [data.identification, ...prev]);
      setAiPreview(null);
      setAiBase64(null);
      setAiNotes('');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to identify medicine.');
    } finally {
      setIdentifying(false);
    }
  };

  const handleVerifyAi = async (id: number, status: 'verified' | 'rejected') => {
    try {
      const resp = await authFetch(`/api/ai/identifications/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verifiedStatus: status }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Verification update failed.');
      setAiHistory((prev) => prev.map((item) => (item.id === id ? data.identification : item)));
      onToast('success', status === 'verified' ? 'Identification verified by staff.' : 'Identification marked rejected.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update verification.');
    }
  };

  const filtered = medicines.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch =
      m.name.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.batchNumber.toLowerCase().includes(q) ||
      (m.supplierName ?? '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filter === 'low_stock') return m.stockQuantity <= m.lowStockThreshold;
    if (filter === 'expiring') {
      const st = getExpiryMeta(m.expiryDate).state;
      return st === 'expired' || st === 'expiring';
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Medicine Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track pharmacy inventory, smart expiry alerts, low-stock warnings, and AI visual identification.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleScanAlerts}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Scan Expiry Alerts</span>
          </button>
          {canWrite && (
            <button
              onClick={() => {
                setEditing(null);
                setForm(EMPTY_MED);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Medicine</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
        <button
          onClick={() => setTab('inventory')}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            tab === 'inventory' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Inventory Stock ({medicines.length})
        </button>
        <button
          onClick={() => setTab('ai')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            tab === 'ai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ScanSearch className="w-4 h-4" />
          <span>AI Medicine Identification</span>
        </button>
      </div>

      {tab === 'inventory' ? (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine, category, batch, or supplier..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              {[
                { id: 'all', label: 'All Medicines' },
                { id: 'low_stock', label: 'Low Stock' },
                { id: 'expiring', label: 'Expiring / Expired' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id as 'all' | 'low_stock' | 'expiring')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === f.id ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {loading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No medicines match your current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs">
                    <tr>
                      <th className="text-left font-medium px-6 py-3.5">Medicine</th>
                      <th className="text-left font-medium px-4 py-3.5">Category</th>
                      <th className="text-left font-medium px-4 py-3.5">Batch / Supplier</th>
                      <th className="text-right font-medium px-4 py-3.5">Stock Qty</th>
                      <th className="text-left font-medium px-4 py-3.5">Expiry</th>
                      {canWrite && <th className="text-right font-medium px-6 py-3.5">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((m) => {
                      const isLow = m.stockQuantity <= m.lowStockThreshold;
                      const exp = getExpiryMeta(m.expiryDate);
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {m.name} {m.strength && <span className="text-slate-500 font-normal">· {m.strength}</span>}
                            </p>
                            <p className="text-xs text-slate-500">{m.dosageForm}</p>
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">{m.category}</td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-mono text-slate-800">{m.batchNumber}</p>
                            <p className="text-slate-500">{m.supplierName || '—'}</p>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                            <span className={isLow ? 'text-amber-700 font-bold' : 'text-slate-900 font-semibold'}>
                              {m.stockQuantity}
                            </span>{' '}
                            <span className="text-xs text-slate-500">{m.unit}</span>
                            {isLow && (
                              <p className="text-[11px] font-sans font-medium text-amber-700">
                                Low stock (min {m.lowStockThreshold})
                              </p>
                            )}
                          </td>
                          <td className={`px-4 py-3.5 text-xs tabular-nums ${exp.className}`}>
                            {exp.label}
                          </td>
                          {canWrite && (
                            <td className="px-6 py-3.5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setEditing(m);
                                    setForm({
                                      name: m.name,
                                      category: m.category,
                                      description: m.description ?? '',
                                      dosageForm: m.dosageForm,
                                      strength: m.strength ?? '',
                                      stockQuantity: m.stockQuantity,
                                      lowStockThreshold: m.lowStockThreshold,
                                      unit: m.unit,
                                      expiryDate: m.expiryDate,
                                      batchNumber: m.batchNumber,
                                      supplierName: m.supplierName ?? '',
                                      supplierContact: m.supplierContact ?? '',
                                      storageInstructions: m.storageInstructions ?? '',
                                    });
                                    setModalOpen(true);
                                  }}
                                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                                  title="Edit medicine"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                {canDelete && (
                                  <button
                                    onClick={() => setDeactivateTarget(m)}
                                    className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                                    title="Deactivate medicine"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* AI Medicine Identification View */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Upload Medicine Image</h2>
              <p className="text-sm text-slate-500 mt-1">
                Upload a clear photo of a tablet, blister pack, or bottle label for assisted identification.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Mandatory Human Verification:</strong> Automated visual suggestions must always be verified by a licensed nurse, pharmacist, or doctor before administering any medication.
              </span>
            </div>

            {canWrite ? (
              <>
                <label className="block border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-6 text-center cursor-pointer transition-colors">
                  {aiPreview ? (
                    <img
                      src={aiPreview}
                      alt="Uploaded medicine preview"
                      className="max-h-56 mx-auto rounded-xl object-contain"
                    />
                  ) : (
                    <div className="py-6 flex flex-col items-center">
                      <Upload className="w-8 h-8 text-sky-600 mb-3" />
                      <p className="text-sm font-medium text-slate-800">Click to upload medicine photo</p>
                      <p className="text-xs text-slate-500 mt-1">PNG, JPEG, or WebP</p>
                    </div>
                  )}
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImagePick} className="hidden" />
                </label>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Optional staff notes (imprint, packaging context)</label>
                  <input
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                    placeholder="e.g. Found in Room 104 tray, white round tablet"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>

                <button
                  onClick={handleIdentify}
                  disabled={!aiBase64 || identifying}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:bg-slate-300 transition-colors"
                >
                  {identifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Analyzing Image...</span>
                    </>
                  ) : (
                    <>
                      <ScanSearch className="w-4 h-4" />
                      <span>Identify Medicine</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-500 py-4">
                Only authorized medical staff (Admin, Nurse, Doctor) can submit medicine images for identification.
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Identification Review Log</h2>
            {aiHistory.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No medicine images have been analyzed yet.
              </p>
            ) : (
              <div className="space-y-4 max-h-[560px] overflow-y-auto pr-1">
                {aiHistory.map((item) => (
                  <div key={item.id} className="pb-4 border-b border-slate-100 last:border-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{item.medicineNameCandidate}</p>
                        <p className="text-xs text-slate-500">
                          Confidence: {item.confidence} · Uploaded by {item.uploadedByName || 'Staff'}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          item.verifiedStatus === 'verified'
                            ? 'text-emerald-700'
                            : item.verifiedStatus === 'rejected'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {item.verifiedStatus.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{item.details}</p>
                    {item.imprintNotes && (
                      <p className="text-xs text-slate-600">
                        <span className="font-medium">Imprint:</span> {item.imprintNotes}
                      </p>
                    )}
                    {item.warnings && (
                      <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-lg">
                        {item.warnings}
                      </p>
                    )}
                    {item.verifiedStatus === 'pending_review' && canWrite && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleVerifyAi(item.id, 'verified')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verify Match
                        </button>
                        <button
                          onClick={() => handleVerifyAi(item.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                    {item.verifiedByName && (
                      <p className="text-[11px] text-slate-500">
                        Reviewed by {item.verifiedByName}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Medicine Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Medicine' : 'Add Medicine to Inventory'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Medicine Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dosage Form</label>
              <select value={form.dosageForm} onChange={(e) => setForm({ ...form, dosageForm: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white">
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup</option>
                <option value="Injection">Injection</option>
                <option value="Inhaler">Inhaler</option>
                <option value="Softgel">Softgel</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Strength</label>
              <input value={form.strength} onChange={(e) => setForm({ ...form, strength: e.target.value })} placeholder="e.g. 500 mg" className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stock Quantity *</label>
              <input type="number" min={0} required value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Low-Stock Threshold *</label>
              <input type="number" min={1} required value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="tablets, bottles, inhalers" className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date *</label>
              <input type="date" required value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number *</label>
              <input required value={form.batchNumber} onChange={(e) => setForm({ ...form, batchNumber: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier Name</label>
              <input value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:bg-sky-400">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Medicine'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        title="Deactivate Medicine"
        description={`Deactivate ${deactivateTarget?.name} (batch ${deactivateTarget?.batchNumber})?`}
        confirmLabel="Deactivate"
        destructive
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  );
}
