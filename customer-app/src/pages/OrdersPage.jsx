import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Package, RotateCcw, ChevronRight, Clock } from 'lucide-react';
import api from '../api/client';
import { fetchCart } from '../store/cartSlice';

const STATUS_COLORS = {
  order_placed: 'bg-amber-100 text-amber-800',
  restaurant_accepted: 'bg-sky-100 text-sky-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready_for_pickup: 'bg-purple-100 text-purple-800',
  delivery_partner_assigned: 'bg-indigo-100 text-indigo-800',
  picked_up: 'bg-blue-100 text-blue-800',
  out_for_delivery: 'bg-teal-100 text-teal-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
  rejected: 'bg-rose-100 text-rose-800',
};

export default function OrdersPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    api
      .get('/orders/my')
      .then((res) => setOrders(res.data.data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, token, navigate]);

  const handleReorder = async (orderId) => {
    try {
      await api.post(`/orders/${orderId}/reorder`);
      dispatch(fetchCart());
      navigate('/cart');
    } catch (_) {}
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4 animate-pulse">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-36 rounded-2xl bg-stone-200 dark:bg-stone-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Your Orders</h1>
        <p className="text-sm text-stone-500">Track live deliveries, reorder favorites, or rate meals</p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-[#24201D] rounded-3xl p-12 text-center border border-stone-200 dark:border-stone-800">
          <Package className="w-12 h-12 text-[#FF642D] mx-auto mb-3" />
          <p className="font-bold text-lg">No orders yet</p>
          <Link
            to="/restaurants"
            className="mt-4 inline-block px-5 py-2.5 rounded-xl bg-[#FF642D] text-white text-sm font-bold"
          >
            Order Something Delicious
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord._id}
              className="bg-white dark:bg-[#24201D] rounded-3xl p-5 border border-stone-200/70 dark:border-stone-800 shadow-warm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={ord.restaurant?.logo || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=150&q=80'}
                    alt={ord.restaurant?.name}
                    className="w-12 h-12 rounded-2xl object-cover"
                  />
                  <div>
                    <h3 className="font-bold text-base">{ord.restaurant?.name}</h3>
                    <p className="text-xs text-stone-400">
                      {ord.orderNumber} • {new Date(ord.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide ${
                    STATUS_COLORS[ord.status] || 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {ord.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="text-xs text-stone-600 dark:text-stone-300 border-t border-b border-stone-100 dark:border-stone-800 py-3 flex flex-wrap justify-between gap-2">
                <span>
                  {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                </span>
                <span className="font-extrabold text-sm text-cravely-charcoal dark:text-white">
                  ₹{ord.pricing?.total}
                </span>
              </div>

              {ord.refundStatus && ord.refundStatus !== 'none' && (
                <p className="text-xs font-bold text-[#FF642D]">
                  Refund Status: {ord.refundStatus.toUpperCase()} (₹{ord.refundAmount})
                </p>
              )}

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => handleReorder(ord._id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold hover:border-[#FF642D]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reorder
                </button>
                <Link
                  to={`/orders/${ord._id}`}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#FF642D] text-white text-xs font-bold"
                >
                  <Clock className="w-3.5 h-3.5" /> Track & Details <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
