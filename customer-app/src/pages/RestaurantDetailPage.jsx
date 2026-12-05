import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Star,
  Clock,
  MapPin,
  Plus,
  Leaf,
  Tag,
  ShoppingBag,
  MessageSquare,
} from 'lucide-react';
import api from '../api/client';
import { VegBadge } from '../components/RestaurantCard';
import FoodCustomizeModal from '../components/FoodCustomizeModal';
import { addCartItem } from '../store/cartSlice';

export default function RestaurantDetailPage() {
  const { idOrSlug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { cart } = useSelector((s) => s.cart);

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vegOnly, setVegOnly] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [customizingItem, setCustomizingItem] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/restaurants/${idOrSlug}`)
      .then((res) => setDetails(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6 animate-pulse">
        <div className="h-64 rounded-3xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-96 rounded-3xl bg-stone-200 dark:bg-stone-800" />
      </div>
    );
  }

  if (!details?.restaurant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-extrabold">Restaurant not found</h2>
        <Link to="/restaurants" className="mt-4 inline-block text-[#FF642D] font-bold">
          Back to Restaurants
        </Link>
      </div>
    );
  }

  const { restaurant, menuItems = [], reviews = [], coupons = [] } = details;

  const filteredMenu = menuItems.filter((item) => (vegOnly ? item.isVeg : true));
  const groupedMenu = filteredMenu.reduce((acc, item) => {
    const sec = item.menuSection || 'Menu';
    acc[sec] = acc[sec] || [];
    acc[sec].push(item);
    return acc;
  }, {});

  const handleAdd = (item) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (item.variants?.length > 0 || item.addons?.length > 0) {
      setCustomizingItem(item);
      return;
    }
    dispatch(addCartItem({ foodItemId: item._id, quantity: 1 }));
  };

  const cartCount = (cart?.items || []).reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Banner Header */}
      <div className="bg-white dark:bg-[#24201D] rounded-3xl overflow-hidden border border-stone-200/70 dark:border-stone-800 shadow-warm">
        <div className="relative h-56 sm:h-72 bg-stone-200">
          <img
            src={restaurant.coverImage || restaurant.logo}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div className="flex items-end gap-4">
              {restaurant.logo && (
                <img
                  src={restaurant.logo}
                  alt={restaurant.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-lg"
                />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{restaurant.name}</h1>
                  {!restaurant.isOpen && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-xs font-bold">
                      CLOSED
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-stone-200 mt-1">
                  {(restaurant.cuisines || []).join(' • ')}
                </p>
                <p className="text-xs text-stone-300 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FFC857]" />
                  {restaurant.address?.line1}, {restaurant.address?.city}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-3.5 py-2 rounded-2xl bg-emerald-600 text-white text-center">
                <div className="flex items-center gap-1 font-extrabold text-base justify-center">
                  <Star className="w-4 h-4 fill-current" />
                  {Number(restaurant.rating || 4.3).toFixed(1)}
                </div>
                <p className="text-[10px] opacity-90">{restaurant.totalReviews} reviews</p>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur-md text-center">
                <div className="flex items-center gap-1 font-bold text-sm">
                  <Clock className="w-4 h-4 text-[#FFC857]" />
                  {restaurant.deliveryTimeMinutes} mins
                </div>
                <p className="text-[10px] text-stone-200">
                  {restaurant.openingHours?.open || '09:00'} - {restaurant.openingHours?.close || '23:00'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Coupons strip */}
        {coupons.length > 0 && (
          <div className="p-4 flex gap-3 overflow-x-auto scrollbar-hide border-t border-stone-100 dark:border-stone-800">
            {coupons.map((c) => (
              <div
                key={c._id}
                className="shrink-0 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-[#FFF9F3] dark:bg-stone-800 border border-[#FF642D]/30"
              >
                <Tag className="w-4 h-4 text-[#FF642D]" />
                <div>
                  <p className="text-xs font-extrabold">{c.title}</p>
                  <p className="text-[11px] text-stone-500">Use code {c.code}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs + Veg filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('menu')}
            className={`px-5 py-2 rounded-xl text-sm font-bold transition ${
              activeTab === 'menu'
                ? 'bg-[#292522] dark:bg-[#FF642D] text-white'
                : 'bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800'
            }`}
          >
            Menu ({menuItems.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-5 py-2 rounded-xl text-sm font-bold transition inline-flex items-center gap-1.5 ${
              activeTab === 'reviews'
                ? 'bg-[#292522] dark:bg-[#FF642D] text-white'
                : 'bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Reviews ({reviews.length})
          </button>
        </div>

        {activeTab === 'menu' && (
          <button
            onClick={() => setVegOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition ${
              vegOnly
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'bg-white dark:bg-[#24201D] border-stone-200 dark:border-stone-800'
            }`}
          >
            <Leaf className="w-3.5 h-3.5" /> Veg Only
          </button>
        )}
      </div>

      {/* Menu Sections */}
      {activeTab === 'menu' ? (
        <div className="space-y-8 pb-20">
          {Object.entries(groupedMenu).map(([section, items]) => (
            <div key={section} className="space-y-4">
              <h2 className="text-xl font-extrabold flex items-center gap-2">
                {section}
                <span className="text-xs font-semibold text-stone-400">({items.length})</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => {
                  const effectivePrice =
                    item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;
                  const hasCustomizations = item.variants?.length > 0 || item.addons?.length > 0;
                  return (
                    <div
                      key={item._id}
                      className={`bg-white dark:bg-[#24201D] rounded-2xl p-4 border border-stone-200/70 dark:border-stone-800 flex justify-between gap-4 ${
                        !item.isAvailable ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <VegBadge isVeg={item.isVeg} />
                          {item.isBestSeller && (
                            <span className="px-2 py-0.5 rounded bg-[#FFC857]/25 text-[#292522] dark:text-[#FFC857] text-[10px] font-extrabold">
                              BESTSELLER
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-base">{item.name}</h3>
                        <div className="flex items-baseline gap-2">
                          <span className="font-extrabold text-sm">₹{effectivePrice}</span>
                          {item.discountPrice > 0 && (
                            <span className="text-xs text-stone-400 line-through">₹{item.price}</span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                          {item.description}
                        </p>
                        {hasCustomizations && (
                          <p className="text-[11px] font-semibold text-[#FF642D]">
                            Customizable options available
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-between shrink-0">
                        <img
                          src={
                            item.image ||
                            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80'
                          }
                          alt={item.name}
                          className="w-28 h-24 rounded-2xl object-cover bg-stone-200"
                        />
                        {item.isAvailable && restaurant.isOpen ? (
                          <button
                            onClick={() => handleAdd(item)}
                            className="-mt-4 px-5 py-1.5 rounded-xl bg-white dark:bg-stone-900 border-2 border-[#FF642D] text-[#FF642D] hover:bg-[#FF642D] hover:text-white font-extrabold text-xs shadow-md transition inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> ADD
                          </button>
                        ) : (
                          <span className="mt-2 text-[11px] font-bold text-stone-400">
                            Unavailable
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white dark:bg-[#24201D] rounded-2xl p-8 text-center border border-stone-200 dark:border-stone-800">
              <p className="font-semibold text-stone-500">No reviews yet for this kitchen.</p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="bg-white dark:bg-[#24201D] rounded-2xl p-5 border border-stone-200 dark:border-stone-800"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#FF642D]/15 text-[#FF642D] font-bold flex items-center justify-center">
                      {rev.user?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{rev.user?.name || 'Cravely Customer'}</p>
                      <p className="text-[11px] text-stone-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                    <Star className="w-3 h-3 fill-current" /> {rev.restaurantRating}
                  </span>
                </div>
                {rev.comment && (
                  <p className="text-sm text-stone-600 dark:text-stone-300 mt-3">{rev.comment}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30 max-w-2xl mx-auto">
          <Link
            to="/cart"
            className="flex items-center justify-between px-6 py-4 rounded-2xl bg-[#FF642D] text-white shadow-2xl shadow-[#FF642D]/40 hover:bg-[#E8531E] transition"
          >
            <div>
              <p className="font-extrabold text-sm">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} • ₹{cart.pricing?.subtotal}
              </p>
              <p className="text-xs opacity-90">From {cart.restaurant?.name}</p>
            </div>
            <span className="inline-flex items-center gap-2 font-extrabold text-sm">
              View Cart <ShoppingBag className="w-4 h-4" />
            </span>
          </Link>
        </div>
      )}

      {customizingItem && (
        <FoodCustomizeModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onAdd={(payload) => {
            dispatch(addCartItem(payload));
            setCustomizingItem(null);
          }}
        />
      )}
    </div>
  );
}
