import { Link } from 'react-router-dom';
import { Star, Clock, Heart, Sparkles } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleWishlistItem } from '../store/authSlice';

export function VegBadge({ isVeg }) {
  return (
    <span
      title={isVeg ? 'Pure Veg' : 'Non-Veg'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-sm border-2 ${
        isVeg ? 'border-emerald-600' : 'border-rose-600'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`}
      />
    </span>
  );
}

export default function RestaurantCard({ restaurant }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const isWishlisted = user?.wishlistRestaurants?.some(
    (id) => (typeof id === 'string' ? id : id._id) === restaurant._id
  );

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    dispatch(toggleWishlistItem({ type: 'restaurant', itemId: restaurant._id }));
  };

  return (
    <Link
      to={`/restaurant/${restaurant.slug || restaurant._id}`}
      className="group bg-white dark:bg-[#24201D] rounded-3xl overflow-hidden border border-stone-200/70 dark:border-stone-800 shadow-warm hover:-translate-y-1 hover:shadow-xl transition-all duration-200 flex flex-col"
    >
      <div className="relative h-48 overflow-hidden bg-stone-200 dark:bg-stone-800">
        <img
          src={
            restaurant.coverImage ||
            restaurant.logo ||
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
          }
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        {restaurant.offerBanner && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF642D] text-white text-xs font-bold shadow">
            <Sparkles className="w-3.5 h-3.5 text-[#FFC857]" />
            {restaurant.offerBanner}
          </div>
        )}

        {user && (
          <button
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-stone-900/90 flex items-center justify-center shadow hover:scale-110 transition"
          >
            <Heart
              className={`w-4 h-4 ${
                isWishlisted ? 'fill-[#FF642D] text-[#FF642D]' : 'text-stone-600 dark:text-stone-300'
              }`}
            />
          </button>
        )}

        {restaurant.isPureVeg && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold">
            PURE VEG
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-lg text-cravely-charcoal dark:text-white line-clamp-1 group-hover:text-[#FF642D] transition">
              {restaurant.name}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shrink-0">
              <Star className="w-3 h-3 fill-current" />
              {Number(restaurant.rating || 4.3).toFixed(1)}
            </span>
          </div>
          <p className="text-sm text-stone-500 dark:text-stone-400 line-clamp-1 mt-1">
            {(restaurant.cuisines || []).join(', ')}
          </p>
        </div>

        <div className="flex items-center justify-between text-xs font-medium text-stone-600 dark:text-stone-300 mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#FF642D]" />
            {restaurant.deliveryTimeMinutes || 30} mins
          </span>
          <span>₹{restaurant.avgCostForTwo || 400} for two</span>
          <span className="text-stone-400">{restaurant.address?.area || restaurant.address?.city}</span>
        </div>
      </div>
    </Link>
  );
}
