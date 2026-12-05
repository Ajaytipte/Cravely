import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api from '../api/client';
import RestaurantCard from '../components/RestaurantCard';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);
  const [restaurants, setRestaurants] = useState([]);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    api.get('/auth/me').then((res) => {
      setRestaurants(res.data.data.user.wishlistRestaurants || []);
    }).catch(() => {});
  }, [user, token, navigate]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-2.5">
        <Heart className="w-6 h-6 text-[#FF642D] fill-[#FF642D]" />
        <h1 className="text-2xl sm:text-3xl font-extrabold">Your Wishlist</h1>
      </div>

      {restaurants.length === 0 ? (
        <div className="bg-white dark:bg-[#24201D] rounded-3xl p-12 text-center border border-stone-200 dark:border-stone-800">
          <p className="font-bold text-lg">No favorite kitchens saved yet</p>
          <Link to="/restaurants" className="mt-3 inline-block text-sm font-bold text-[#FF642D]">
            Explore Kitchens
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {restaurants.map((r) => (
            <RestaurantCard key={r._id} restaurant={r} />
          ))}
        </div>
      )}
    </div>
  );
}
