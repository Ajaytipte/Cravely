import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Trash2, Plus, Minus, Tag, ArrowRight, ShoppingBag } from 'lucide-react';
import {
  fetchCart,
  updateCartItemQty,
  applyCartCoupon,
  clearServerCart,
  clearCartError,
} from '../store/cartSlice';
import { VegBadge } from '../components/RestaurantCard';
import api from '../api/client';

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { cart, error } = useSelector((s) => s.cart);

  const [couponInput, setCouponInput] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
    }
  }, [user, dispatch]);

  useEffect(() => {
    const restId = cart?.restaurant?._id || '';
    api
      .get(`/coupons${restId ? `?restaurantId=${restId}` : ''}`)
      .then((res) => setAvailableCoupons(res.data.data.coupons || []))
      .catch(() => {});
  }, [cart?.restaurant?._id]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-[#FF642D] mx-auto" />
        <h2 className="text-2xl font-extrabold">Sign in to view your cart</h2>
        <p className="text-sm text-stone-500">Save your favorite meals and check out seamlessly.</p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (!cart?.items || cart.items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-[#FF642D]/10 text-[#FF642D] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-extrabold">Your Cravely cart is empty</h2>
        <p className="text-sm text-stone-500">
          Add delicious dishes from neighborhood kitchens to get started.
        </p>
        <Link
          to="/restaurants"
          className="inline-block px-6 py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
        >
          Browse Restaurants
        </Link>
      </div>
    );
  }

  const handleApplyCoupon = (code) => {
    dispatch(clearCartError());
    dispatch(applyCartCoupon(code));
  };

  const p = cart.pricing || {};

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Your Cart</h1>
          <p className="text-sm text-stone-500">
            Ordering from{' '}
            <Link
              to={`/restaurant/${cart.restaurant?.slug || cart.restaurant?._id}`}
              className="font-bold text-[#FF642D] hover:underline"
            >
              {cart.restaurant?.name}
            </Link>
          </p>
        </div>
        <button
          onClick={() => dispatch(clearServerCart())}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline"
        >
          <Trash2 className="w-4 h-4" /> Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          {cart.items.map((item) => (
            <div
              key={item._id}
              className="bg-white dark:bg-[#24201D] rounded-2xl p-4 border border-stone-200/70 dark:border-stone-800 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80'}
                  alt={item.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <VegBadge isVeg={item.isVeg} />
                    <h3 className="font-bold text-sm sm:text-base truncate">{item.name}</h3>
                  </div>
                  {item.selectedVariant?.name && (
                    <p className="text-xs text-stone-500">{item.selectedVariant.name}</p>
                  )}
                  {item.selectedAddons?.length > 0 && (
                    <p className="text-xs text-stone-400">
                      + {item.selectedAddons.map((a) => a.name).join(', ')}
                    </p>
                  )}
                  <p className="text-xs font-bold text-[#FF642D] mt-1">₹{item.unitPrice} each</p>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 rounded-xl px-2 py-1">
                  <button
                    onClick={() =>
                      dispatch(updateCartItemQty({ itemId: item._id, quantity: item.quantity - 1 }))
                    }
                    className="p-1 hover:text-[#FF642D]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-bold text-sm w-5 text-center">{item.quantity}</span>
                  <button
                    onClick={() =>
                      dispatch(updateCartItemQty({ itemId: item._id, quantity: item.quantity + 1 }))
                    }
                    className="p-1 hover:text-[#FF642D]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="font-extrabold text-sm w-14 text-right">₹{item.itemTotal}</span>
              </div>
            </div>
          ))}

          {/* Coupons */}
          <div className="bg-white dark:bg-[#24201D] rounded-2xl p-5 border border-stone-200/70 dark:border-stone-800 space-y-4">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#FF642D]" /> Apply Coupon
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter promo code (e.g. CRAVELY50)"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm uppercase"
              />
              <button
                onClick={() => handleApplyCoupon(couponInput)}
                className="px-5 py-2.5 rounded-xl bg-[#292522] dark:bg-[#FF642D] text-white text-xs font-bold"
              >
                Apply
              </button>
              {cart.couponCode && (
                <button
                  onClick={() => handleApplyCoupon('')}
                  className="px-3 py-2.5 rounded-xl border border-rose-300 text-rose-600 text-xs font-bold"
                >
                  Remove
                </button>
              )}
            </div>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            {cart.couponCode && (
              <p className="text-xs font-bold text-emerald-600">
                Coupon {cart.couponCode} applied! You saved ₹{p.discount}.
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {availableCoupons.map((c) => (
                <button
                  key={c._id}
                  onClick={() => {
                    setCouponInput(c.code);
                    handleApplyCoupon(c.code);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FFF9F3] dark:bg-stone-800 border border-[#FF642D]/30 text-xs font-bold hover:border-[#FF642D]"
                >
                  {c.code} • {c.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 shadow-warm sticky top-24 space-y-4">
            <h2 className="text-lg font-extrabold">Bill Details</h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Item Subtotal</span>
                <span className="font-semibold">₹{p.subtotal}</span>
              </div>
              {p.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Coupon Discount ({cart.couponCode})</span>
                  <span>-₹{p.discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">Delivery Fee</span>
                <span className="font-semibold">
                  {p.deliveryFee === 0 ? <span className="text-emerald-600">FREE</span> : `₹${p.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Restaurant Packaging</span>
                <span className="font-semibold">₹{p.packagingFee}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Taxes & GST (5%)</span>
                <span className="font-semibold">₹{p.tax}</span>
              </div>
              <div className="border-t border-stone-200 dark:border-stone-800 pt-3 flex justify-between text-base font-extrabold">
                <span>To Pay</span>
                <span className="text-[#FF642D]">₹{p.total}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 rounded-2xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/30 flex items-center justify-center gap-2 transition"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
