import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  MapPin,
  Search,
  ShoppingBag,
  Bell,
  Moon,
  Sun,
  User,
  LogOut,
  Heart,
  Package,
  LifeBuoy,
  ChevronDown,
  Menu,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import CravelyLogo from './CravelyLogo';
import { logout, setLocation } from '../store/authSlice';
import { resetCartState } from '../store/cartSlice';
import { toggleDarkMode } from '../store/themeSlice';
import api from '../api/client';
import { getSocket } from '../api/socket';

const PRESET_LOCATIONS = [
  { label: 'Koregaon Park, Pune', city: 'Pune', lat: 18.5362, lng: 73.894 },
  { label: 'Baner High Street, Pune', city: 'Pune', lat: 18.559, lng: 73.7868 },
  { label: 'Kothrud, Paud Road, Pune', city: 'Pune', lat: 18.5074, lng: 73.8077 },
  { label: 'Viman Nagar, Pune', city: 'Pune', lat: 18.5679, lng: 73.9143 },
  { label: 'Hinjewadi Phase 1, Pune', city: 'Pune', lat: 18.5913, lng: 73.7389 },
  { label: 'FC Road, Shivajinagar, Pune', city: 'Pune', lat: 18.5284, lng: 73.8414 },
  { label: 'Wakad, Pune', city: 'Pune', lat: 18.5987, lng: 73.7604 },
  { label: 'Kharadi IT Park, Pune', city: 'Pune', lat: 18.5515, lng: 73.9348 },
  { label: 'Koramangala 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
];

function loadCustomLocations() {
  try {
    return JSON.parse(localStorage.getItem('cravely_custom_locations')) || [];
  } catch {
    return [];
  }
}

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, location } = useSelector((s) => s.auth);
  const { cart } = useSelector((s) => s.cart);
  const { darkMode } = useSelector((s) => s.theme);

  const [searchQuery, setSearchQuery] = useState('');
  const [showLocMenu, setShowLocMenu] = useState(false);
  const [customLocations, setCustomLocations] = useState(loadCustomLocations);
  const [newArea, setNewArea] = useState('');
  const [newCity, setNewCity] = useState('Pune');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const selectDeliveryLocation = (loc) => {
    dispatch(setLocation(loc));
    setShowLocMenu(false);
    setMobileMenu(false);
    if (user) {
      api.put('/auth/profile', { selectedLocation: loc }).catch(() => {});
    }
  };

  const handleAddLocation = (e) => {
    e.preventDefault();
    const area = newArea.trim();
    const city = newCity.trim() || 'Pune';
    if (!area) return;
    const label = area.toLowerCase().includes(city.toLowerCase()) ? area : `${area}, ${city}`;
    const newLoc = { label, city, lat: 18.5204, lng: 73.8567 };
    const updated = [newLoc, ...customLocations.filter((l) => l.label !== label)].slice(0, 6);
    setCustomLocations(updated);
    localStorage.setItem('cravely_custom_locations', JSON.stringify(updated));
    setNewArea('');
    selectDeliveryLocation(newLoc);
  };

  const removeCustomLocation = (labelToRemove) => {
    const updated = customLocations.filter((l) => l.label !== labelToRemove);
    setCustomLocations(updated);
    localStorage.setItem('cravely_custom_locations', JSON.stringify(updated));
  };

  const itemCount = (cart?.items || []).reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    api.get('/notifications').then((res) => {
      setUnreadCount(res.data.data.unreadCount || 0);
    }).catch(() => {});

    const socket = getSocket();
    const onNotif = () => setUnreadCount((c) => c + 1);
    socket.on('notification:new', onNotif);
    return () => socket.off('notification:new', onNotif);
  }, [user]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate(`/restaurants?search=${encodeURIComponent(searchQuery.trim())}`);
    setMobileMenu(false);
  };

  const handleLogout = () => {
    dispatch(logout());
    dispatch(resetCartState());
    setShowUserMenu(false);
    navigate('/');
  };

  return (
    <>
    <header className="sticky top-0 z-40 bg-cravely-cream/95 dark:bg-[#191614]/95 backdrop-blur-md border-b border-stone-200/70 dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="shrink-0">
            <CravelyLogo size="sm" />
          </Link>

          {/* Location Selector Button */}
          <button
            onClick={() => setShowLocMenu(true)}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-xs font-semibold hover:border-[#FF642D] transition max-w-[230px]"
          >
            <MapPin className="w-4 h-4 text-[#FF642D] shrink-0" />
            <span className="truncate">{location?.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
          </button>
        </div>

        {/* Search bar */}
        <form onSubmit={handleSearchSubmit} className="hidden lg:flex flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search biryani, pizza, restaurants..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-sm focus:outline-none focus:border-[#FF642D]"
          />
        </form>

        {/* Right actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/restaurants"
            className="hidden sm:inline-block text-sm font-semibold px-3 py-1.5 rounded-xl hover:bg-stone-200/50 dark:hover:bg-stone-800"
          >
            Explore
          </Link>

          <button
            onClick={() => dispatch(toggleDarkMode())}
            title="Toggle theme"
            className="p-2 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 hover:border-[#FF642D] transition"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#FFC857]" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>

          {user && (
            <Link
              to="/notifications"
              className="relative p-2 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 hover:border-[#FF642D] transition"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF642D] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
          )}

          <Link
            to="/cart"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#292522] dark:bg-[#FF642D] text-white text-sm font-bold hover:opacity-95 transition"
          >
            <ShoppingBag className="w-4 h-4 text-[#FFC857] dark:text-white" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#FF642D] dark:bg-[#292522] text-white text-xs font-extrabold">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 hover:border-[#FF642D]"
              >
                <div className="w-6 h-6 rounded-full bg-[#FF642D] text-white text-xs font-bold flex items-center justify-center">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <span className="hidden md:inline text-sm font-semibold max-w-[100px] truncate">
                  {user.name?.split(' ')[0]}
                </span>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#24201D] rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800 p-2 z-50">
                  <div className="px-3 py-2 border-b border-stone-100 dark:border-stone-800 mb-1">
                    <p className="font-bold text-sm truncate">{user.name}</p>
                    <p className="text-xs text-stone-400 truncate">{user.email || user.phone}</p>
                  </div>
                  <Link
                    to="/orders"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <Package className="w-4 h-4 text-[#FF642D]" /> My Orders
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <User className="w-4 h-4 text-[#FF642D]" /> Profile & Addresses
                  </Link>
                  <Link
                    to="/wishlist"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <Heart className="w-4 h-4 text-[#FF642D]" /> Wishlist
                  </Link>
                  <Link
                    to="/support"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <LifeBuoy className="w-4 h-4 text-[#FF642D]" /> Support & Refunds
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 mt-1"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white text-sm font-bold shadow-sm"
            >
              Sign In
            </Link>
          )}

          <button
            onClick={() => setMobileMenu((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-stone-200 dark:border-stone-800"
          >
            {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileMenu && (
        <div className="lg:hidden px-4 pb-4 space-y-3 border-t border-stone-200 dark:border-stone-800 pt-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search restaurants or dishes..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-sm"
            />
          </form>
          <button
            type="button"
            onClick={() => {
              setMobileMenu(false);
              setShowLocMenu(true);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-xs font-semibold"
          >
            <span className="flex items-center gap-2 truncate">
              <MapPin className="w-4 h-4 text-[#FF642D] shrink-0" />
              {location?.label}
            </span>
            <span className="text-[#FF642D] font-bold shrink-0">Change / Add</span>
          </button>
        </div>
      )}
    </header>

      {/* Location Picker & Add Location Modal */}
      {showLocMenu && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowLocMenu(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#24201D] rounded-3xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold">Delivery Location</h3>
                <p className="text-xs text-stone-400">Add your area or pick a Pune neighborhood</p>
              </div>
              <button
                onClick={() => setShowLocMenu(false)}
                className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLocation} className="space-y-2.5 p-3.5 rounded-2xl bg-[#FFF9F3] dark:bg-stone-900 border border-[#FF642D]/25">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF642D] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Your Location
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="Area / Street (e.g., Balewadi High St)"
                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:border-[#FF642D]"
                />
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City"
                  className="w-24 px-3 py-2 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs focus:outline-none focus:border-[#FF642D]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white text-xs font-bold transition"
              >
                Add & Set Delivery Location
              </button>
            </form>

            {customLocations.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Saved Locations
                </p>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {customLocations.map((loc) => (
                    <div
                      key={loc.label}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                        location?.label === loc.label
                          ? 'border-[#FF642D] bg-[#FF642D]/10 text-[#FF642D]'
                          : 'border-stone-200 dark:border-stone-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectDeliveryLocation(loc)}
                        className="flex items-center gap-2 flex-1 text-left truncate"
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{loc.label}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomLocation(loc.label)}
                        className="text-stone-400 hover:text-rose-600 p-1"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Popular Areas (Pune & More)
              </p>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {PRESET_LOCATIONS.map((loc) => (
                  <button
                    key={loc.label}
                    type="button"
                    onClick={() => selectDeliveryLocation(loc)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      location?.label === loc.label
                        ? 'border-[#FF642D] bg-[#FF642D] text-white'
                        : 'border-stone-200 dark:border-stone-700 hover:border-[#FF642D]'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
