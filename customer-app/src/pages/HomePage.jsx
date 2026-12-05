import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  Sparkles,
  Tag,
  ChevronRight,
  Star,
  Plus,
  Flame,
  Award,
  Clock,
} from 'lucide-react';
import api from '../api/client';
import RestaurantCard, { VegBadge } from '../components/RestaurantCard';
import FoodCustomizeModal from '../components/FoodCustomizeModal';
import { addCartItem } from '../store/cartSlice';

export default function HomePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, location } = useSelector((s) => s.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [customizingItem, setCustomizingItem] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/restaurants/home')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/restaurants?search=${encodeURIComponent(search.trim())}`);
    } else {
      navigate('/restaurants');
    }
  };

  const handleQuickAdd = (item) => {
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

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-pulse">
        <div className="h-72 rounded-3xl bg-stone-200 dark:bg-stone-800" />
        <div className="grid grid-cols-3 sm:grid-cols-7 gap-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-72 rounded-3xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-[#292522] text-white p-7 sm:p-12 shadow-warm">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#FF642D]/25 blur-3xl pointer-events-none" />
        <div className="absolute right-10 bottom-0 w-72 h-72 rounded-full bg-[#FFC857]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-[#FFC857] text-xs font-bold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" /> Delivering fresh in {location?.city || 'Bengaluru'}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight">
              Good food. <span className="text-[#FF642D]">Great cravings.</span>
            </h1>
            <p className="text-stone-300 text-sm sm:text-base max-w-xl">
              From wood-fired Neapolitan pizzas to slow-cooked Hyderabadi biryani — Cravely brings your
              neighborhood’s best kitchens straight to your table.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 pt-1 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search for Biryani, Pizza, Dosa or kitchens..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white text-cravely-charcoal text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#FF642D]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3.5 rounded-2xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/30 transition shrink-0"
              >
                Find Food
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {(data?.banners || []).slice(0, 2).map((banner, idx) => (
              <Link
                key={idx}
                to="/restaurants"
                className="group relative h-44 sm:h-52 rounded-2xl overflow-hidden border border-white/10"
              >
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4 flex flex-col justify-end">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFC857]">
                    {banner.badge}
                  </span>
                  <p className="font-bold text-sm leading-snug mt-0.5">{banner.title}</p>
                  {banner.couponCode && (
                    <span className="mt-1.5 inline-block w-fit px-2 py-0.5 rounded bg-[#FF642D] text-[10px] font-bold">
                      Code: {banner.couponCode}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold">What are you craving?</h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
              Tap a category to explore curated kitchens
            </p>
          </div>
          <Link
            to="/restaurants"
            className="text-sm font-bold text-[#FF642D] inline-flex items-center gap-1 hover:underline"
          >
            View all <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-3 sm:gap-4">
          {(data?.categories || []).map((cat) => (
            <Link
              key={cat._id}
              to={`/restaurants?category=${encodeURIComponent(cat.slug)}`}
              className="group bg-white dark:bg-[#24201D] rounded-2xl p-3 border border-stone-200/70 dark:border-stone-800 text-center hover:border-[#FF642D] hover:-translate-y-0.5 transition shadow-sm"
            >
              <div className="w-16 h-16 mx-auto rounded-full overflow-hidden mb-2.5 ring-2 ring-[#FFC857]/40 group-hover:ring-[#FF642D]">
                <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
              </div>
              <p className="font-bold text-xs sm:text-sm truncate">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Offers & Discounts */}
      {data?.offers?.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Tag className="w-5 h-5 text-[#FF642D]" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Deals & Coupons for You</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.offers.map((offer) => (
              <div
                key={offer._id}
                className="bg-gradient-to-r from-[#FF642D]/10 via-[#FFC857]/15 to-white dark:from-[#FF642D]/20 dark:to-[#24201D] rounded-2xl p-4 border border-[#FF642D]/25 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#FF642D] text-white text-xs font-extrabold tracking-wide">
                    {offer.code}
                  </span>
                  <h3 className="font-bold text-base mt-2">{offer.title}</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    {offer.description}
                  </p>
                </div>
                <button
                  onClick={() => copyCoupon(offer.code)}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold hover:border-[#FF642D]"
                >
                  {copiedCode === offer.code ? 'Copied!' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Ordered Restaurants */}
      {data?.recentlyOrderedRestaurants?.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-5">
            <Clock className="w-5 h-5 text-[#FF642D]" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Order Again</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.recentlyOrderedRestaurants.map((r) => (
              <RestaurantCard key={r._id} restaurant={r} />
            ))}
          </div>
        </section>
      )}

      {/* Popular Restaurants */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#FF642D]" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Popular Near You</h2>
          </div>
          <Link
            to="/restaurants?sort=popular"
            className="text-sm font-bold text-[#FF642D] inline-flex items-center gap-1 hover:underline"
          >
            See more <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {(data?.popularRestaurants || []).map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
      </section>

      {/* Recommended Dishes */}
      {data?.recommendedDishes?.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-5">
            <Award className="w-5 h-5 text-[#FF642D]" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Chef’s Recommended Dishes</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data.recommendedDishes.slice(0, 6).map((dish) => {
              const effectivePrice =
                dish.discountPrice && dish.discountPrice > 0 ? dish.discountPrice : dish.price;
              return (
                <div
                  key={dish._id}
                  className="bg-white dark:bg-[#24201D] rounded-2xl p-4 border border-stone-200/70 dark:border-stone-800 shadow-warm flex gap-4 items-center"
                >
                  <img
                    src={dish.image}
                    alt={dish.name}
                    className="w-24 h-24 rounded-2xl object-cover shrink-0 bg-stone-200"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <VegBadge isVeg={dish.isVeg} />
                      <span className="text-[11px] font-semibold text-stone-400 truncate">
                        {dish.restaurant?.name}
                      </span>
                    </div>
                    <Link
                      to={`/restaurant/${dish.restaurant?.slug || dish.restaurant?._id}`}
                      className="font-bold text-sm sm:text-base line-clamp-1 hover:text-[#FF642D] mt-1 block"
                    >
                      {dish.name}
                    </Link>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-extrabold text-base">₹{effectivePrice}</span>
                        {dish.discountPrice > 0 && (
                          <span className="text-xs text-stone-400 line-through">₹{dish.price}</span>
                        )}
                      </div>
                      <button
                        onClick={() => handleQuickAdd(dish)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white text-xs font-bold transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Top Rated */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-[#FFC857] fill-[#FFC857]" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Top-Rated Kitchens</h2>
          </div>
          <Link
            to="/restaurants?sort=rating"
            className="text-sm font-bold text-[#FF642D] inline-flex items-center gap-1 hover:underline"
          >
            Explore all <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.topRatedRestaurants || []).map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
      </section>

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
