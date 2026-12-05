import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../api/client';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);
  const [notifications, setNotifications] = useState([]);

  const load = () => {
    api.get('/notifications').then((res) => setNotifications(res.data.data.notifications || [])).catch(() => {});
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    load();
  }, [user, token, navigate]);

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Bell className="w-6 h-6 text-[#FF642D]" /> Notifications
        </h1>
        <button
          onClick={markAll}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF642D] hover:underline"
        >
          <CheckCheck className="w-4 h-4" /> Mark all read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="bg-white dark:bg-[#24201D] rounded-2xl p-8 text-center text-sm text-stone-500">
            You’re all caught up!
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl p-4 border ${
                n.isRead
                  ? 'bg-white dark:bg-[#24201D] border-stone-200 dark:border-stone-800'
                  : 'bg-[#FF642D]/5 border-[#FF642D]/40'
              }`}
            >
              <div className="flex justify-between items-start gap-2">
                <h3 className="font-bold text-sm">{n.title}</h3>
                <span className="text-[11px] text-stone-400">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">{n.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
