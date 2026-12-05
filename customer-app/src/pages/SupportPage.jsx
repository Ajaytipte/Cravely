import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { LifeBuoy, Send } from 'lucide-react';
import api from '../api/client';

export default function SupportPage() {
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);
  const [tickets, setTickets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('order_issue');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');

  const load = () => {
    api.get('/support/my').then((res) => setTickets(res.data.data.tickets || [])).catch(() => {});
    api.get('/orders/my').then((res) => setOrders(res.data.data.orders || [])).catch(() => {});
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    load();
  }, [user, token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/support', { subject, category, orderId: orderId || undefined, message });
    setSubject('');
    setMessage('');
    load();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200 dark:border-stone-800 space-y-4"
        >
          <h1 className="text-xl font-extrabold flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#FF642D]" /> Customer Support
          </h1>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g., Missing item or refund query)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
          >
            <option value="order_issue">Order Issue</option>
            <option value="payment_refund">Payment & Refund</option>
            <option value="delivery">Delivery Experience</option>
            <option value="quality">Food Quality</option>
            <option value="other">Other</option>
          </select>
          <select
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
          >
            <option value="">Related Order (Optional)</option>
            {orders.map((o) => (
              <option key={o._id} value={o._id}>
                {o.orderNumber} — ₹{o.pricing?.total}
              </option>
            ))}
          </select>
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how we can help..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" /> Submit Ticket
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <h2 className="text-xl font-extrabold">Your Support Tickets</h2>
        {tickets.length === 0 ? (
          <div className="bg-white dark:bg-[#24201D] rounded-2xl p-8 text-center text-sm text-stone-500">
            No support tickets raised yet.
          </div>
        ) : (
          tickets.map((t) => (
            <div
              key={t._id}
              className="bg-white dark:bg-[#24201D] rounded-2xl p-5 border border-stone-200 dark:border-stone-800 space-y-2"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-sm">{t.subject}</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFC857]/25 text-xs font-bold uppercase">
                  {t.status}
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">{t.message}</p>
              {t.adminResponse && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  <strong>Cravely Support:</strong> {t.adminResponse}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
