import { useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import {
  ChefHat,
  UtensilsCrossed,
  BarChart3,
  Tag,
  Settings,
  LogOut,
  Power,
  Plus,
  Trash2,
  Edit3,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  IndianRupee,
} from 'lucide-react';
import api from './api/client';
import PartnerAuth from './pages/PartnerAuth';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState('orders'); // orders | menu | offers | analytics | profile

  const [restaurant, setRestaurant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Dish Form Modal
  const [dishModal, setDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [dishForm, setDishForm] = useState({
    name: '',
    description: '',
    price: '',
    discountPrice: '',
    menuSection: 'Chef Specials',
    category: '',
    isVeg: true,
    isRecommended: false,
    isAvailable: true,
    variantsJson: '[]',
    addonsJson: '[]',
  });
  const [dishImageFile, setDishImageFile] = useState(null);

  // Coupon Form
  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscount: 100,
    minOrderAmount: 199,
  });

  // Profile Form
  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    cuisines: '',
    deliveryTimeMinutes: 30,
    deliveryFee: 29,
    minOrderAmount: 99,
    avgCostForTwo: 450,
    offerBanner: '',
    openTime: '09:00',
    closeTime: '23:00',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadPartnerData = useCallback(async () => {
    try {
      const [restRes, ordRes, menuRes, catRes, coupRes, anaRes] = await Promise.all([
        api.get('/restaurants/partner/me'),
        api.get('/orders/partner/list'),
        api.get('/foods/partner/menu'),
        api.get('/foods/categories'),
        api.get('/coupons/partner/me'),
        api.get('/restaurants/partner/analytics'),
      ]);
      const r = restRes.data.data.restaurant;
      setRestaurant(r);
      setProfileForm({
        name: r.name || '',
        description: r.description || '',
        cuisines: (r.cuisines || []).join(', '),
        deliveryTimeMinutes: r.deliveryTimeMinutes || 30,
        deliveryFee: r.deliveryFee || 29,
        minOrderAmount: r.minOrderAmount || 99,
        avgCostForTwo: r.avgCostForTwo || 450,
        offerBanner: r.offerBanner || '',
        openTime: r.openingHours?.open || '09:00',
        closeTime: r.openingHours?.close || '23:00',
      });
      setOrders(ordRes.data.data.orders || []);
      setMenu(menuRes.data.data.items || []);
      setCategories(catRes.data.data.categories || []);
      setCoupons(coupRes.data.data.coupons || []);
      setAnalytics(anaRes.data.data);
    } catch (_) {}
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('cravely_partner_token');
    if (!token) {
      setBooting(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.data.user);
        loadPartnerData();
      })
      .catch(() => localStorage.removeItem('cravely_partner_token'))
      .finally(() => setBooting(false));
  }, [loadPartnerData]);

  useEffect(() => {
    if (!restaurant?._id) return;
    const token = localStorage.getItem('cravely_partner_token');
    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';
    const socket = io(socketUrl, { auth: { token }, transports: ['websocket', 'polling'] });
    socket.emit('join:restaurant', restaurant._id);

    socket.on('order:new', (newOrder) => {
      setOrders((prev) => [newOrder, ...prev.filter((o) => o._id !== newOrder._id)]);
      notify(`New order ${newOrder.orderNumber} received!`);
    });
    socket.on('order:status_updated', (updated) => {
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
    });
    return () => socket.disconnect();
  }, [restaurant?._id]);

  const handleToggleOpen = async () => {
    const res = await api.patch('/restaurants/partner/toggle-open', {});
    setRestaurant(res.data.data.restaurant);
    notify(res.data.data.restaurant.isOpen ? 'Kitchen is now OPEN' : 'Kitchen is now CLOSED');
  };

  const handleOrderStatus = async (orderId, status) => {
    const res = await api.patch(`/orders/partner/${orderId}/status`, { status });
    setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.data.order : o)));
    notify(`Order updated to ${status.replace(/_/g, ' ')}`);
    loadPartnerData();
  };

  const openDishForm = (dish = null) => {
    setEditingDish(dish);
    setDishImageFile(null);
    if (dish) {
      setDishForm({
        name: dish.name,
        description: dish.description || '',
        price: dish.price,
        discountPrice: dish.discountPrice || '',
        menuSection: dish.menuSection || 'Menu',
        category: dish.category?._id || dish.category || '',
        isVeg: dish.isVeg,
        isRecommended: dish.isRecommended,
        isAvailable: dish.isAvailable,
        variantsJson: JSON.stringify(dish.variants || []),
        addonsJson: JSON.stringify(dish.addons || []),
      });
    } else {
      setDishForm({
        name: '',
        description: '',
        price: '',
        discountPrice: '',
        menuSection: 'Chef Specials',
        category: categories[0]?._id || '',
        isVeg: true,
        isRecommended: false,
        isAvailable: true,
        variantsJson: '[]',
        addonsJson: '[]',
      });
    }
    setDishModal(true);
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(dishForm).forEach(([k, v]) => {
      if (k === 'variantsJson') fd.append('variants', v);
      else if (k === 'addonsJson') fd.append('addons', v);
      else fd.append(k, v);
    });
    if (dishImageFile) fd.append('image', dishImageFile);

    if (editingDish) {
      await api.put(`/foods/partner/${editingDish._id}`, fd);
      notify('Dish updated!');
    } else {
      await api.post('/foods/partner', fd);
      notify('New dish added to menu!');
    }
    setDishModal(false);
    loadPartnerData();
  };

  const handleToggleDishAvail = async (dish) => {
    await api.put(`/foods/partner/${dish._id}`, { isAvailable: !dish.isAvailable });
    setMenu((prev) =>
      prev.map((d) => (d._id === dish._id ? { ...d, isAvailable: !d.isAvailable } : d))
    );
  };

  const handleDeleteDish = async (id) => {
    await api.delete(`/foods/partner/${id}`);
    setMenu((prev) => prev.filter((d) => d._id !== id));
    notify('Dish deleted');
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    await api.post('/coupons/partner/me', {
      ...couponForm,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    setCouponForm({
      code: '',
      title: '',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscount: 100,
      minOrderAmount: 199,
    });
    loadPartnerData();
    notify('Offer coupon created!');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', profileForm.name);
    fd.append('description', profileForm.description);
    fd.append('cuisines', profileForm.cuisines);
    fd.append('deliveryTimeMinutes', profileForm.deliveryTimeMinutes);
    fd.append('deliveryFee', profileForm.deliveryFee);
    fd.append('minOrderAmount', profileForm.minOrderAmount);
    fd.append('avgCostForTwo', profileForm.avgCostForTwo);
    fd.append('offerBanner', profileForm.offerBanner);
    fd.append(
      'openingHours',
      JSON.stringify({ open: profileForm.openTime, close: profileForm.closeTime })
    );
    if (logoFile) fd.append('logo', logoFile);
    if (coverFile) fd.append('coverImage', coverFile);

    await api.put('/restaurants/partner/me', fd);
    loadPartnerData();
    notify('Restaurant profile updated!');
  };

  if (booting) return <div className="p-10 text-center font-bold">Loading Cravely Partner...</div>;
  if (!user) {
    return (
      <PartnerAuth
        onSuccess={(u) => {
          setUser(u);
          loadPartnerData();
        }}
      />
    );
  }

  const activeOrders = orders.filter((o) =>
    ['order_placed', 'restaurant_accepted', 'preparing', 'ready_for_pickup'].includes(o.status)
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FFF9F3]">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#292522] text-white p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-extrabold">
              Crave<span className="text-[#FF642D]">ly</span>
            </h1>
            <p className="text-xs text-[#FFC857] font-semibold">Restaurant Partner Portal</p>
          </div>

          {restaurant && (
            <div className="p-3.5 rounded-2xl bg-white/10 space-y-2">
              <p className="font-bold text-sm truncate">{restaurant.name}</p>
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                    restaurant.approvalStatus === 'approved'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {restaurant.approvalStatus}
                </span>
                <button
                  onClick={handleToggleOpen}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    restaurant.isOpen ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  <Power className="w-3 h-3" /> {restaurant.isOpen ? 'OPEN' : 'CLOSED'}
                </button>
              </div>
            </div>
          )}

          <nav className="space-y-1.5 text-sm font-semibold">
            {[
              { id: 'orders', label: `Live Orders (${activeOrders.length})`, icon: ChefHat },
              { id: 'menu', label: `Menu Items (${menu.length})`, icon: UtensilsCrossed },
              { id: 'offers', label: 'Offers & Coupons', icon: Tag },
              { id: 'analytics', label: 'Sales & Analytics', icon: BarChart3 },
              { id: 'profile', label: 'Kitchen Profile', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition ${
                    tab === item.id ? 'bg-[#FF642D] text-white' : 'text-stone-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem('cravely_partner_token');
            setUser(null);
          }}
          className="mt-6 flex items-center gap-2 text-xs font-bold text-stone-400 hover:text-white"
        >
          <LogOut className="w-4 h-4" /> Sign Out ({user.name})
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 space-y-6 overflow-y-auto">
        {toast && (
          <div className="fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl bg-[#292522] text-white text-sm font-bold shadow-xl border border-[#FF642D]">
            {toast}
          </div>
        )}

        {restaurant?.approvalStatus !== 'approved' && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center gap-3 text-sm font-semibold">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            Your restaurant is currently <strong>{restaurant?.approvalStatus}</strong>. Super Admin approval is required before your kitchen goes live to customers.
          </div>
        )}

        {/* LIVE ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-extrabold">Incoming & Active Orders</h2>
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-stone-200 text-stone-500">
                No orders yet. Incoming customer orders will appear here in real time.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {orders.map((ord) => (
                  <div
                    key={ord._id}
                    className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-extrabold text-[#FF642D]">{ord.orderNumber}</span>
                        <h3 className="font-bold text-base">{ord.customer?.name}</h3>
                        <p className="text-xs text-stone-400">
                          {new Date(ord.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#FFC857]/25 text-xs font-extrabold uppercase">
                        {ord.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="bg-[#FFF9F3] rounded-2xl p-3 space-y-1 text-xs">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between font-medium">
                          <span>
                            {it.quantity}x {it.name}
                            {it.selectedVariant?.name ? ` (${it.selectedVariant.name})` : ''}
                          </span>
                          <span>₹{it.itemTotal}</span>
                        </div>
                      ))}
                      <div className="border-t border-stone-200 pt-2 mt-2 flex justify-between font-extrabold text-sm">
                        <span>Total ({ord.paymentMethod?.toUpperCase()})</span>
                        <span>₹{ord.pricing?.total}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {ord.status === 'order_placed' && (
                        <>
                          <button
                            onClick={() => handleOrderStatus(ord._id, 'restaurant_accepted')}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Accept Order
                          </button>
                          <button
                            onClick={() => handleOrderStatus(ord._id, 'rejected')}
                            className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </>
                      )}
                      {ord.status === 'restaurant_accepted' && (
                        <button
                          onClick={() => handleOrderStatus(ord._id, 'preparing')}
                          className="w-full py-2.5 rounded-xl bg-[#FF642D] text-white text-xs font-bold"
                        >
                          Start Preparing
                        </button>
                      )}
                      {ord.status === 'preparing' && (
                        <button
                          onClick={() => handleOrderStatus(ord._id, 'ready_for_pickup')}
                          className="w-full py-2.5 rounded-xl bg-[#292522] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <Clock className="w-4 h-4 text-[#FFC857]" /> Mark Ready for Pickup
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MENU MANAGEMENT */}
        {tab === 'menu' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold">Menu Management</h2>
              <button
                onClick={() => openDishForm()}
                className="px-4 py-2.5 rounded-xl bg-[#FF642D] text-white text-sm font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Dish
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {menu.map((dish) => (
                <div
                  key={dish._id}
                  className="bg-white rounded-2xl p-4 border border-stone-200 flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-3.5">
                    <img
                      src={dish.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80'}
                      alt={dish.name}
                      className="w-20 h-20 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase text-stone-400">
                        {dish.menuSection} • {dish.isVeg ? 'VEG' : 'NON-VEG'}
                      </span>
                      <h3 className="font-bold text-sm truncate">{dish.name}</h3>
                      <p className="font-extrabold text-sm text-[#FF642D] mt-1">₹{dish.price}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs">
                    <button
                      onClick={() => handleToggleDishAvail(dish)}
                      className={`px-3 py-1 rounded-lg font-bold ${
                        dish.isAvailable
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {dish.isAvailable ? 'In Stock' : 'Out of Stock'}
                    </button>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openDishForm(dish)}
                        className="p-1.5 rounded-lg hover:bg-stone-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteDish(dish._id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* OFFERS */}
        {tab === 'offers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateCoupon}
              className="lg:col-span-5 bg-white rounded-3xl p-6 border border-stone-200 space-y-3.5 h-fit"
            >
              <h2 className="text-lg font-extrabold">Create Restaurant Offer</h2>
              <input
                required
                placeholder="Coupon Code (e.g., CRUST20)"
                value={couponForm.code}
                onChange={(e) => setCouponForm((c) => ({ ...c, code: e.target.value.toUpperCase() }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm uppercase"
              />
              <input
                required
                placeholder="Offer Title (e.g., 20% OFF above ₹299)"
                value={couponForm.title}
                onChange={(e) => setCouponForm((c) => ({ ...c, title: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm((c) => ({ ...c, discountType: e.target.value }))}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Value"
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm((c) => ({ ...c, discountValue: Number(e.target.value) }))}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Max Discount"
                  value={couponForm.maxDiscount}
                  onChange={(e) => setCouponForm((c) => ({ ...c, maxDiscount: Number(e.target.value) }))}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
                <input
                  type="number"
                  placeholder="Min Order"
                  value={couponForm.minOrderAmount}
                  onChange={(e) => setCouponForm((c) => ({ ...c, minOrderAmount: Number(e.target.value) }))}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
              >
                Publish Offer
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-lg font-extrabold">Your Active Offers</h2>
              {coupons.map((c) => (
                <div
                  key={c._id}
                  className="bg-white rounded-2xl p-4 border border-stone-200 flex items-center justify-between"
                >
                  <div>
                    <span className="px-2.5 py-0.5 rounded bg-[#FF642D] text-white text-xs font-extrabold">
                      {c.code}
                    </span>
                    <p className="font-bold text-sm mt-1">{c.title}</p>
                    <p className="text-xs text-stone-400">
                      Used {c.usedCount}/{c.usageLimit} times
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await api.patch(`/coupons/partner/${c._id}/toggle`);
                      loadPartnerData();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <h2 className="text-2xl font-extrabold">Revenue & Performance</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Daily Revenue', val: `₹${analytics.summary.dailyRevenue}` },
                { label: 'Weekly Revenue', val: `₹${analytics.summary.weeklyRevenue}` },
                { label: 'Monthly Revenue', val: `₹${analytics.summary.monthlyRevenue}` },
                { label: 'Completion Rate', val: `${analytics.summary.completionRate}%` },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-2xl p-5 border border-stone-200">
                  <p className="text-xs font-bold text-stone-400 uppercase">{stat.label}</p>
                  <p className="text-2xl font-extrabold mt-1 flex items-center gap-1">
                    <IndianRupee className="w-5 h-5 text-[#FF642D]" />
                    {stat.val.replace('₹', '')}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-stone-200 space-y-4">
                <h3 className="font-extrabold">7-Day Revenue Trend</h3>
                <div className="space-y-2.5">
                  {analytics.chart.map((d) => {
                    const max = Math.max(100, ...analytics.chart.map((x) => x.revenue));
                    return (
                      <div key={d.date} className="flex items-center gap-3 text-xs">
                        <span className="w-20 text-stone-500">{d.date.slice(5)}</span>
                        <div className="flex-1 h-4 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#FF642D] rounded-full"
                            style={{ width: `${(d.revenue / max) * 100}%` }}
                          />
                        </div>
                        <span className="w-16 text-right font-bold">₹{d.revenue}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-stone-200 space-y-4">
                <h3 className="font-extrabold">Top Ordered Dishes</h3>
                {analytics.topDishes.length === 0 ? (
                  <p className="text-sm text-stone-400">No dish sales recorded yet.</p>
                ) : (
                  analytics.topDishes.map((d, idx) => (
                    <div key={d.name} className="flex justify-between text-sm font-semibold py-2 border-b border-stone-100">
                      <span>
                        #{idx + 1} {d.name}
                      </span>
                      <span className="text-[#FF642D] font-extrabold">{d.count} sold</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-3xl bg-white rounded-3xl p-6 border border-stone-200 space-y-4"
          >
            <h2 className="text-2xl font-extrabold">Kitchen Profile & Media</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-stone-400">Restaurant Name</label>
                <input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400">Cuisines</label>
                <input
                  value={profileForm.cuisines}
                  onChange={(e) => setProfileForm((p) => ({ ...p, cuisines: e.target.value }))}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400">Logo Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="w-full mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400">Cover Banner Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                  className="w-full mt-1 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400">Opening Time</label>
                <input
                  type="time"
                  value={profileForm.openTime}
                  onChange={(e) => setProfileForm((p) => ({ ...p, openTime: e.target.value }))}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-400">Closing Time</label>
                <input
                  type="time"
                  value={profileForm.closeTime}
                  onChange={(e) => setProfileForm((p) => ({ ...p, closeTime: e.target.value }))}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-400">Description</label>
              <textarea
                rows={3}
                value={profileForm.description}
                onChange={(e) => setProfileForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
            >
              Save Kitchen Profile
            </button>
          </form>
        )}
      </main>

      {/* Add/Edit Dish Modal */}
      {dishModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveDish}
            className="bg-white max-w-lg w-full rounded-3xl p-6 space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-xl font-extrabold">{editingDish ? 'Edit Dish' : 'Add New Dish'}</h3>
            <input
              required
              placeholder="Dish Name"
              value={dishForm.name}
              onChange={(e) => setDishForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={dishForm.description}
              onChange={(e) => setDishForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                placeholder="Price (₹)"
                value={dishForm.price}
                onChange={(e) => setDishForm((f) => ({ ...f, price: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
              <input
                type="number"
                placeholder="Discount Price (Optional)"
                value={dishForm.discountPrice}
                onChange={(e) => setDishForm((f) => ({ ...f, discountPrice: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Menu Section (e.g., Starters)"
                value={dishForm.menuSection}
                onChange={(e) => setDishForm((f) => ({ ...f, menuSection: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
              <select
                value={dishForm.category}
                onChange={(e) => setDishForm((f) => ({ ...f, category: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-4 text-xs font-bold">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={dishForm.isVeg}
                  onChange={(e) => setDishForm((f) => ({ ...f, isVeg: e.target.checked }))}
                />
                Pure Veg
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={dishForm.isRecommended}
                  onChange={(e) => setDishForm((f) => ({ ...f, isRecommended: e.target.checked }))}
                />
                Recommended
              </label>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-400">Food Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setDishImageFile(e.target.files?.[0] || null)}
                className="w-full mt-1 text-xs"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDishModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-stone-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#FF642D] text-white text-xs font-bold"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
