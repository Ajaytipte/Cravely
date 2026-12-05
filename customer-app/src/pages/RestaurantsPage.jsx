import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Leaf, Star, X } from 'lucide-react';
import api from '../api/client';
import RestaurantCard from '../components/RestaurantCard';

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [pureVeg, setPureVeg] = useState(searchParams.get('pureVeg') === 'true');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [maxCost, setMaxCost] = useState(searchParams.get('maxCost') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'rating');
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/foods/categories').then((res) => setCategories(res.data.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || '');
    setPureVeg(searchParams.get('pureVeg') === 'true');
    if (searchParams.get('sort')) setSort(searchParams.get('sort'));
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (pureVeg) params.set('pureVeg', 'true');
    if (minRating) params.set('minRating', minRating);
    if (maxCost) params.set('maxCost', maxCost);
    if (sort) params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '8');

    api
      .get(`/restaurants?${params.toString()}`)
      .then((res) => {
        setRestaurants(res.data.data.restaurants || []);
        setPagination(res.data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, category, pureVeg, minRating, maxCost, sort, page]);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setPureVeg(false);
    setMinRating('');
    setMaxCost('');
    setSort('rating');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Explore Restaurants</h1>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {pagination.total} kitchens ready to deliver to your doorstep
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search kitchens, cuisines, dishes..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:border-[#FF642D]"
          />
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white dark:bg-[#24201D] rounded-2xl p-4 border border-stone-200/70 dark:border-stone-800 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-400 mr-1">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
        </span>

        <button
          onClick={() => {
            setPureVeg((v) => !v);
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            pureVeg
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-stone-200 dark:border-stone-700 hover:border-emerald-600'
          }`}
        >
          <Leaf className="w-3.5 h-3.5" /> Pure Veg
        </button>

        <button
          onClick={() => {
            setMinRating((r) => (r === '4.5' ? '' : '4.5'));
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            minRating === '4.5'
              ? 'border-[#FF642D] bg-[#FF642D] text-white'
              : 'border-stone-200 dark:border-stone-700 hover:border-[#FF642D]'
          }`}
        >
          <Star className="w-3.5 h-3.5 fill-current" /> 4.5+ Rated
        </button>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-semibold"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>

        <select
          value={maxCost}
          onChange={(e) => {
            setMaxCost(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-semibold"
        >
          <option value="">Any Budget</option>
          <option value="350">Under ₹350 for two</option>
          <option value="500">Under ₹500 for two</option>
          <option value="700">Under ₹700 for two</option>
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-semibold ml-auto"
        >
          <option value="rating">Sort: Highest Rated</option>
          <option value="popular">Sort: Most Popular</option>
          <option value="delivery_time">Sort: Fastest Delivery</option>
          <option value="cost_low">Sort: Cost Low to High</option>
          <option value="cost_high">Sort: Cost High to Low</option>
        </select>

        {(search || category || pureVeg || minRating || maxCost) && (
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
          >
            <X className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-72 rounded-3xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="bg-white dark:bg-[#24201D] rounded-3xl p-12 text-center border border-stone-200 dark:border-stone-800">
          <p className="text-lg font-bold">No restaurants matched your filters</p>
          <p className="text-sm text-stone-500 mt-1">Try resetting filters or searching for another dish.</p>
          <button
            onClick={clearFilters}
            className="mt-4 px-5 py-2 rounded-xl bg-[#FF642D] text-white text-sm font-bold"
          >
            Show All Restaurants
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {restaurants.map((r) => (
              <RestaurantCard key={r._id} restaurant={r} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {[...Array(pagination.totalPages)].map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-xl text-sm font-bold transition ${
                      page === p
                        ? 'bg-[#FF642D] text-white'
                        : 'bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
