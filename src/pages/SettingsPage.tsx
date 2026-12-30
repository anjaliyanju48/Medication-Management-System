import { useEffect, useState } from 'react';
import { Volume2, ShieldCheck, Database } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { loadVoicePrefs, saveVoicePrefs, speakReminder, type VoicePreferences } from '../lib/voice.ts';
import type { AppUser, UserRole } from '../types.ts';

export function SettingsPage({
  user,
  previewRole,
  onPreviewRole,
  onUserUpdated,
  onToast,
}: {
  user: AppUser;
  previewRole: UserRole | null;
  onPreviewRole: (role: UserRole | null) => void;
  onUserUpdated: (u: AppUser) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [saving, setSaving] = useState(false);

  const [voice, setVoice] = useState<VoicePreferences>(loadVoicePrefs());
  const [allUsers, setAllUsers] = useState<AppUser[]>([]);

  const isAdmin = user.role === 'admin';

  useEffect(() => {
    if (isAdmin) {
      authFetch('/api/users')
        .then((r) => r.json())
        .then((d) => setAllUsers(d.users ?? []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const resp = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone: phone || null }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not update profile.');
      onUserUpdated(data.user);
      onToast('success', 'Profile updated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId: number, role: UserRole) => {
    try {
      const resp = await authFetch(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Role update failed.');
      setAllUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
      onToast('success', `Updated role to ${role}.`);
    } catch {
      onToast('error', 'Failed to update user role.');
    }
  };

  const handleVoiceChange = (next: VoicePreferences) => {
    setVoice(next);
    saveVoicePrefs(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your profile, voice reminder settings, and role permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Settings */}
        <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Personal Profile</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input disabled value={user.email} className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl" />
          </div>
          <p className="text-xs text-slate-500">
            Assigned database role: <strong className="text-slate-900 capitalize">{user.role}</strong>
          </p>
          <button type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Voice Reminder Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Voice Reminder Preferences</h2>
            <Volume2 className="w-5 h-5 text-sky-600" />
          </div>
          <label className="flex items-center gap-3 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={voice.enabled}
              onChange={(e) => handleVoiceChange({ ...voice, enabled: e.target.checked })}
              className="w-4 h-4 rounded accent-sky-600"
            />
            <span>Enable spoken audio reminders for scheduled doses</span>
          </label>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Speaking Rate: <span className="font-mono">{voice.rate.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min={0.75}
              max={1.25}
              step={0.05}
              value={voice.rate}
              onChange={(e) => handleVoiceChange({ ...voice, rate: Number(e.target.value) })}
              className="w-full accent-sky-600"
            />
          </div>
          <button
            onClick={() => {
              const ok = speakReminder(
                'MediCare reminder check. Morning medication round for Room 104 is ready to administer.',
                voice,
              );
              if (!ok) onToast('info', 'Speech synthesis is not available in this browser.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-sky-700 bg-sky-50 border border-sky-100 rounded-xl hover:bg-sky-100"
          >
            <Volume2 className="w-4 h-4" />
            Test Voice Reminder
          </button>
        </div>
      </div>

      {/* Admin Role Preview & Management */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">Role Access Preview</h2>
                <p className="text-xs text-slate-500">
                  Preview sidebar navigation and module visibility for any user role.
                </p>
              </div>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['admin', 'nurse', 'caretaker', 'doctor', 'family'] as UserRole[]).map((r) => {
                const active = (previewRole ?? user.role) === r;
                return (
                  <button
                    key={r}
                    onClick={() => {
                      onPreviewRole(r === user.role ? null : r);
                      onToast('info', `Viewing workspace as ${r}.`);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize ${
                      active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Registered Accounts &amp; Roles</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Name</th>
                    <th className="text-left font-medium px-4 py-3">Email</th>
                    <th className="text-right font-medium px-4 py-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{u.fullName}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-right">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                          className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="admin">Admin</option>
                          <option value="nurse">Nurse</option>
                          <option value="caretaker">Caretaker</option>
                          <option value="doctor">Doctor</option>
                          <option value="family">Family</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-5 flex items-start gap-3 text-xs text-sky-900">
        <Database className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          All resident profiles, medicines, prescriptions, schedules, administration logs, emergency contacts, notifications, consultations, and family links are persisted securely in PostgreSQL. Reference SQL DDL scripts are included at <code className="font-mono">database/schema_reference.sql</code>.
        </p>
      </div>
    </div>
  );
}
