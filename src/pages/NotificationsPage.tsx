import { useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, AlertTriangle, ShieldAlert, Clock } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { NotificationItem } from '../types.ts';

export function NotificationsPage({
  onToast,
  onUnreadCount,
}: {
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
  onUnreadCount: (count: number) => void;
}) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const resp = await authFetch('/api/notifications');
      const data = await resp.json();
      const rows = (data.notifications ?? []) as NotificationItem[];
      setItems(rows);
      onUnreadCount(rows.filter((n) => !n.isRead).length);
    } catch {
      onToast('error', 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const markRead = async (id: number) => {
    try {
      await authFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      const next = items.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      setItems(next);
      onUnreadCount(next.filter((n) => !n.isRead).length);
    } catch {
      onToast('error', 'Unable to mark notification as read.');
    }
  };

  const markAllRead = async () => {
    try {
      await authFetch('/api/notifications/mark-all-read', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      onUnreadCount(0);
      onToast('success', 'All notifications marked as read.');
    } catch {
      onToast('error', 'Action failed.');
    }
  };

  const scanSmartAlerts = async () => {
    try {
      const resp = await authFetch('/api/notifications/scan-alerts', { method: 'POST' });
      const data = await resp.json();
      onToast(
        'info',
        data.createdCount > 0
          ? `Found and created ${data.createdCount} new stock/expiry alert(s).`
          : 'No new stock or expiry issues detected.',
      );
      await loadData();
    } catch {
      onToast('error', 'Failed to run smart alert scan.');
    }
  };

  const filtered = items.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter !== 'all') return n.type === filter;
    return true;
  });

  const getIcon = (type: NotificationItem['type']) => {
    if (type === 'emergency') return ShieldAlert;
    if (type === 'expiry' || type === 'low_stock') return AlertTriangle;
    if (type === 'missed' || type === 'reminder') return Clock;
    return Bell;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Notifications &amp; Reminders
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Medication reminders, missed dose alerts, smart expiry warnings, and low-stock notifications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={scanSmartAlerts}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Run Expiry &amp; Stock Scan</span>
          </button>
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'missed', label: 'Missed Doses' },
          { id: 'expiry', label: 'Expiry Alerts' },
          { id: 'low_stock', label: 'Low Stock' },
          { id: 'emergency', label: 'Emergency' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              filter === f.id ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No notifications in this category.
          </div>
        ) : (
          filtered.map((n) => {
            const Icon = getIcon(n.type);
            const iconColor =
              n.severity === 'critical'
                ? 'text-red-600 bg-red-50'
                : n.severity === 'warning'
                  ? 'text-amber-600 bg-amber-50'
                  : 'text-sky-600 bg-sky-50';

            return (
              <div
                key={n.id}
                className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                  n.isRead ? 'opacity-70' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold capitalize text-slate-700">
                        {n.type.replace('_', ' ')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`font-medium capitalize ${
                          n.severity === 'critical'
                            ? 'text-red-700'
                            : n.severity === 'warning'
                              ? 'text-amber-700'
                              : 'text-sky-700'
                        }`}
                      >
                        {n.severity}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-400 tabular-nums">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1">{n.title}</h3>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 rounded-lg hover:bg-sky-100 whitespace-nowrap shrink-0"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
