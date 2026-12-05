import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapPin, Plus, CreditCard, Banknote, ShieldCheck, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { fetchCart } from '../store/cartSlice';

export default function CheckoutPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);
  const { cart } = useSelector((s) => s.cart);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    line1: '',
    landmark: '',
    city: 'Bengaluru',
    pincode: '',
    contactPhone: user?.phone || '',
  });
  const [instructions, setInstructions] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '9876543210');
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Razorpay test modal state
  const [rzpModal, setRzpModal] = useState(null);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    dispatch(fetchCart());
    api
      .get('/addresses')
      .then((res) => {
        const list = res.data.data.addresses || [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def._id);
          setContactPhone(def.contactPhone || user?.phone || '9876543210');
        } else {
          setShowNewAddr(true);
        }
      })
      .catch(() => {});
  }, [user, token, dispatch, navigate]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/addresses', newAddr);
      const created = res.data.data.address;
      setAddresses((prev) => [created, ...prev]);
      setSelectedAddressId(created._id);
      setShowNewAddr(false);
      setNewAddr({
        label: 'Home',
        line1: '',
        landmark: '',
        city: 'Bengaluru',
        pincode: '',
        contactPhone: user?.phone || '',
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId && !showNewAddr) {
      setError('Please select or add a delivery address.');
      return;
    }
    setError('');
    setPlacing(true);
    try {
      const idempotencyKey = `crv_${user._id}_${Date.now()}`;
      const res = await api.post('/orders', {
        addressId: selectedAddressId || undefined,
        deliveryAddress: !selectedAddressId ? newAddr : undefined,
        deliveryInstructions: instructions,
        contactPhone,
        paymentMethod,
        idempotencyKey,
      });

      const order = res.data.data.order;

      if (paymentMethod === 'razorpay') {
        const rzpRes = await api.post('/payments/razorpay/create-order', { orderId: order._id });
        setRzpModal({
          order,
          razorpayOrder: rzpRes.data.data.razorpayOrder,
          mode: rzpRes.data.data.mode,
        });
        setPlacing(false);
        return;
      }

      dispatch(fetchCart());
      navigate(`/orders/${order._id}`);
    } catch (err) {
      setError(err.message);
      setPlacing(false);
    }
  };

  const handleConfirmRazorpayTest = async () => {
    if (!rzpModal) return;
    setPlacing(true);
    try {
      await api.post('/payments/razorpay/verify', {
        orderId: rzpModal.order._id,
        razorpay_order_id: rzpModal.razorpayOrder.id,
        razorpay_payment_id: `pay_test_${Date.now()}`,
        simulateTestSuccess: true,
      });
      dispatch(fetchCart());
      navigate(`/orders/${rzpModal.order._id}`);
    } catch (err) {
      setError(err.message);
      setPlacing(false);
    }
  };

  const p = cart?.pricing || {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold mb-6">Checkout</h1>

      {error && (
        <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 text-sm font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Address */}
          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#FF642D]" /> Delivery Address
              </h2>
              <button
                onClick={() => setShowNewAddr((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#FF642D] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Add New
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <label
                  key={addr._id}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    selectedAddressId === addr._id
                      ? 'border-[#FF642D] bg-[#FF642D]/5'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm">{addr.label}</span>
                    <input
                      type="radio"
                      name="addr"
                      checked={selectedAddressId === addr._id}
                      onChange={() => setSelectedAddressId(addr._id)}
                      className="accent-[#FF642D]"
                    />
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300">{addr.line1}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {addr.city} - {addr.pincode}
                  </p>
                </label>
              ))}
            </div>

            {showNewAddr && (
              <form onSubmit={handleSaveAddress} className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
                <div className="grid grid-cols-3 gap-2">
                  {['Home', 'Work', 'Other'].map((lbl) => (
                    <button
                      type="button"
                      key={lbl}
                      onClick={() => setNewAddr((a) => ({ ...a, label: lbl }))}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        newAddr.label === lbl
                          ? 'border-[#FF642D] bg-[#FF642D]/10 text-[#FF642D]'
                          : 'border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <input
                  required
                  placeholder="House/Flat No, Building, Street"
                  value={newAddr.line1}
                  onChange={(e) => setNewAddr((a) => ({ ...a, line1: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
                  />
                  <input
                    required
                    placeholder="Pincode"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr((a) => ({ ...a, pincode: e.target.value }))}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#292522] text-white text-xs font-bold"
                >
                  Save Address
                </button>
              </form>
            )}
          </div>

          {/* Contact & Instructions */}
          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-4">
            <h2 className="font-extrabold text-lg">Delivery Instructions</h2>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Contact phone number"
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Leave at door, call upon arrival, avoid ringing bell..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
          </div>

          {/* Payment Method */}
          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-3">
            <h2 className="font-extrabold text-lg">Payment Method</h2>
            <label
              className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                paymentMethod === 'razorpay'
                  ? 'border-[#FF642D] bg-[#FF642D]/5'
                  : 'border-stone-200 dark:border-stone-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-[#FF642D]" />
                <div>
                  <p className="font-bold text-sm">Razorpay (UPI / Cards / NetBanking)</p>
                  <p className="text-xs text-stone-400">Test mode checkout with signature verification</p>
                </div>
              </div>
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'razorpay'}
                onChange={() => setPaymentMethod('razorpay')}
                className="accent-[#FF642D]"
              />
            </label>

            <label
              className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                paymentMethod === 'cod'
                  ? 'border-[#FF642D] bg-[#FF642D]/5'
                  : 'border-stone-200 dark:border-stone-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <Banknote className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="font-bold text-sm">Cash on Delivery (COD)</p>
                  <p className="text-xs text-stone-400">Pay via cash or UPI when food arrives</p>
                </div>
              </div>
              <input
                type="radio"
                name="pay"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="accent-[#FF642D]"
              />
            </label>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 shadow-warm sticky top-24 space-y-4">
            <h2 className="font-extrabold text-lg">Order Summary</h2>
            <p className="text-xs font-semibold text-stone-500">
              {cart?.items?.length || 0} items from {cart?.restaurant?.name}
            </p>
            <div className="space-y-2 text-sm border-t border-stone-100 dark:border-stone-800 pt-3">
              <div className="flex justify-between">
                <span className="text-stone-500">Subtotal</span>
                <span>₹{p.subtotal || 0}</span>
              </div>
              {p.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Discount</span>
                  <span>-₹{p.discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">Delivery + Packaging</span>
                <span>₹{(p.deliveryFee || 0) + (p.packagingFee || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">GST</span>
                <span>₹{p.tax || 0}</span>
              </div>
              <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex justify-between font-extrabold text-lg">
                <span>Grand Total</span>
                <span className="text-[#FF642D]">₹{p.total || 0}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={placing || !cart?.items?.length}
              className="w-full py-3.5 rounded-2xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/30 transition disabled:opacity-50"
            >
              {placing ? 'Processing...' : `Place Order • ₹${p.total || 0}`}
            </button>
            <p className="text-[11px] text-stone-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Server-verified Cravely checkout
            </p>
          </div>
        </div>
      </div>

      {/* Razorpay Test Checkout Modal */}
      {rzpModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#24201D] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF642D]">
                  Razorpay Test Mode
                </span>
                <h3 className="text-xl font-extrabold mt-0.5">Complete Payment</h3>
              </div>
              <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-700 font-extrabold text-sm">
                ₹{rzpModal.order.pricing.total}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900 text-xs space-y-1">
              <p><span className="text-stone-400">Order No:</span> <strong>{rzpModal.order.orderNumber}</strong></p>
              <p><span className="text-stone-400">RZP Order ID:</span> <code>{rzpModal.razorpayOrder.id}</code></p>
              <p><span className="text-stone-400">Mode:</span> {rzpModal.mode}</p>
            </div>
            <button
              onClick={handleConfirmRazorpayTest}
              disabled={placing}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {placing ? 'Verifying Signature...' : 'Authorize & Pay Test Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
