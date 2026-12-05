import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Phone,
  Star,
  Navigation,
  XCircle,
  Truck,
  ChefHat,
} from 'lucide-react';
import api from '../api/client';
import { getSocket } from '../api/socket';

const STEPS = [
  { key: 'order_placed', label: 'Order Placed' },
  { key: 'restaurant_accepted', label: 'Restaurant Accepted' },
  { key: 'preparing', label: 'Food Preparation' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup' },
  { key: 'delivery_partner_assigned', label: 'Partner Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);

  // Review state
  const [restRating, setRestRating] = useState(5);
  const [delivRating, setDelivRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const loadOrder = () => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
    const socket = getSocket();
    socket.emit('join:order', id);

    const onUpdated = (updated) => {
      if (updated?._id === id) setOrder(updated);
    };
    const onRiderLocation = (loc) => {
      if (loc?.orderId === id) {
        setOrder((prev) =>
          prev ? { ...prev, riderLocation: { lat: loc.lat, lng: loc.lng, updatedAt: loc.updatedAt } } : prev
        );
      }
    };

    socket.on('order:status_updated', onUpdated);
    socket.on('order:rider_location', onRiderLocation);

    return () => {
      socket.emit('leave:order', id);
      socket.off('order:status_updated', onUpdated);
      socket.off('order:rider_location', onRiderLocation);
    };
  }, [id]);

  const handleCancel = async () => {
    try {
      const res = await api.post(`/orders/${id}/cancel`, {
        reason: cancelReason || 'Changed my mind',
      });
      setOrder(res.data.data.order);
      setShowCancel(false);
    } catch (_) {}
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        orderId: order._id,
        restaurantRating: restRating,
        deliveryRating: delivRating,
        comment,
      });
      setOrder((prev) => ({ ...prev, isRated: true }));
      setReviewMsg('Thank you for rating your Cravely order!');
    } catch (err) {
      setReviewMsg(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 animate-pulse space-y-6">
        <div className="h-48 rounded-3xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-72 rounded-3xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold">Order not found</h2>
        <Link to="/orders" className="text-[#FF642D] font-bold mt-2 inline-block">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'cancelled' || order.status === 'rejected';
  const canCancel = ['order_placed', 'restaurant_accepted', 'preparing'].includes(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF642D]">
            Live Order Tracking
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            {order.orderNumber} • {order.restaurant?.name}
          </h1>
        </div>
        {canCancel && (
          <button
            onClick={() => setShowCancel(true)}
            className="px-4 py-2 rounded-xl border border-rose-300 text-rose-600 text-xs font-bold hover:bg-rose-50"
          >
            Cancel Order
          </button>
        )}
      </div>

      {/* Live Map + Status Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-6">
          {isCancelled ? (
            <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-700 dark:text-rose-300 flex items-start gap-3">
              <XCircle className="w-6 h-6 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-extrabold text-base uppercase">{order.status}</h3>
                <p className="text-sm mt-1">{order.cancellationReason}</p>
                {order.refundStatus !== 'none' && (
                  <p className="text-xs font-bold mt-2">
                    Refund Status: {order.refundStatus.toUpperCase()} (₹{order.refundAmount})
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return (
                  <div key={step.key} className="flex items-center gap-3.5">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition ${
                        done
                          ? 'bg-[#FF642D] text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-400'
                      } ${active ? 'ring-4 ring-[#FF642D]/25' : ''}`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <div className="flex-1 flex items-center justify-between">
                      <span
                        className={`text-sm ${
                          active
                            ? 'font-extrabold text-[#FF642D]'
                            : done
                            ? 'font-semibold'
                            : 'text-stone-400'
                        }`}
                      >
                        {step.label}
                      </span>
                      {active && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFC857]/25 text-[#292522] dark:text-[#FFC857]">
                          Current
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Live Delivery Route Visual */}
          <div className="rounded-2xl bg-[#FFF9F3] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-[#FF642D]" /> Live Route Telemetry
              </span>
              {order.riderLocation?.lat && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${order.riderLocation.lat},${order.riderLocation.lng}&destination=${order.deliveryAddress?.lat || 12.9352},${order.deliveryAddress?.lng || 77.6245}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#FF642D] hover:underline"
                >
                  Open in Google Maps ↗
                </a>
              )}
            </div>
            <div className="relative h-28 rounded-xl bg-gradient-to-r from-[#FF642D]/10 via-[#FFC857]/15 to-emerald-500/10 border border-dashed border-stone-300 dark:border-stone-700 flex items-center justify-between px-6">
              <div className="text-center">
                <div className="w-9 h-9 rounded-full bg-[#292522] text-white flex items-center justify-center mx-auto">
                  <ChefHat className="w-4 h-4 text-[#FFC857]" />
                </div>
                <p className="text-[10px] font-bold mt-1">Kitchen</p>
              </div>

              <div className="flex-1 mx-3 h-1 bg-stone-300 dark:bg-stone-700 relative rounded-full">
                <div
                  className="h-full bg-[#FF642D] rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(10, ((Math.max(0, currentIdx)) / 7) * 100)}%` }}
                />
                <div
                  className="absolute -top-3.5 -translate-x-1/2 w-8 h-8 rounded-full bg-[#FF642D] text-white flex items-center justify-center shadow-lg transition-all duration-500"
                  style={{ left: `${Math.max(8, Math.min(92, ((Math.max(0, currentIdx)) / 7) * 100))}%` }}
                >
                  <Truck className="w-4 h-4" />
                </div>
              </div>

              <div className="text-center">
                <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                  <MapPin className="w-4 h-4" />
                </div>
                <p className="text-[10px] font-bold mt-1">You</p>
              </div>
            </div>
            {order.riderLocation?.lat && (
              <p className="text-[11px] text-stone-400">
                Rider GPS: {Number(order.riderLocation.lat).toFixed(4)},{' '}
                {Number(order.riderLocation.lng).toFixed(4)}
              </p>
            )}
          </div>
        </div>

        {/* Right column: Rider + Bill + Address */}
        <div className="lg:col-span-5 space-y-5">
          {order.deliveryPartner?.user && (
            <div className="bg-white dark:bg-[#24201D] rounded-3xl p-5 border border-stone-200/70 dark:border-stone-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Delivery Partner
                </p>
                <p className="font-bold text-base mt-0.5">{order.deliveryPartner.user.name}</p>
                <p className="text-xs text-stone-500">
                  {order.deliveryPartner.vehicleType?.toUpperCase()} • {order.deliveryPartner.vehicleNumber}
                </p>
              </div>
              <a
                href={`tel:${order.deliveryPartner.user.phone}`}
                className="w-10 h-10 rounded-xl bg-[#FF642D]/10 text-[#FF642D] flex items-center justify-center"
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          )}

          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-5 border border-stone-200/70 dark:border-stone-800 space-y-3">
            <h3 className="font-extrabold text-base">Items & Payment</h3>
            <div className="space-y-2 text-xs">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-bold">₹{item.itemTotal}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-stone-100 dark:border-stone-800 pt-3 flex justify-between font-extrabold text-sm">
              <span>Total ({order.paymentMethod?.toUpperCase()} • {order.paymentStatus})</span>
              <span className="text-[#FF642D]">₹{order.pricing?.total}</span>
            </div>
            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 text-xs text-stone-500">
              <p className="font-bold text-cravely-charcoal dark:text-white">Delivering to:</p>
              <p>{order.deliveryAddress?.line1}, {order.deliveryAddress?.city}</p>
            </div>
          </div>

          {/* Rating Box */}
          {order.status === 'delivered' && !order.isRated && (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white dark:bg-[#24201D] rounded-3xl p-5 border border-stone-200/70 dark:border-stone-800 space-y-3"
            >
              <h3 className="font-extrabold text-base">Rate Your Experience</h3>
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Restaurant Food</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setRestRating(n)}>
                      <Star
                        className={`w-5 h-5 ${
                          n <= restRating ? 'fill-[#FFC857] text-[#FFC857]' : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              {order.deliveryPartner && (
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Delivery Partner</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button type="button" key={n} onClick={() => setDelivRating(n)}>
                        <Star
                          className={`w-5 h-5 ${
                            n <= delivRating ? 'fill-[#FF642D] text-[#FF642D]' : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you loved..."
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FF642D] text-white font-bold text-xs"
              >
                Submit Review
              </button>
            </form>
          )}
          {reviewMsg && <p className="text-xs font-bold text-emerald-600">{reviewMsg}</p>}
        </div>
      </div>

      {showCancel && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#24201D] max-w-md w-full rounded-3xl p-6 space-y-4">
            <h3 className="font-extrabold text-lg">Cancel Order {order.orderNumber}?</h3>
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation..."
              className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancel(false)}
                className="flex-1 py-2.5 rounded-xl border border-stone-300 text-xs font-bold"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancel}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
