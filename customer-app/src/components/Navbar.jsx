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
} from 'lucide-react';
import CravelyLogo from './CravelyLogo';
import { logout, setLocation } from '../store/authSlice';
import { resetCartState } from '../store/cartSlice';
import { toggleDarkMode } from '../store/themeSlice';
import api from '../api/client';
import { getSocket } from '../api/socket';

const PRESET_LOCATIONS = [
  { label: 'Koramangala 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { label: 'Indiranagar 100 Feet Rd, Bengaluru', city: 'Bengaluru', lat: 12.9716, lng: 77.6412 },
  { label: 'Jayanagar 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.925, lng: 77.5938 },
  { label: 'HSR Layout Sector 2, Bengaluru', city: 'Bengaluru', lat: 12.9116, lng: 77.6389 },
  { label: 'MG Road & Church Street, Bengaluru', city: 'Bengaluru', lat: 12.975, lng: 77.605 },
];

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, location } = useSelector((s) => s.auth);
  const { cart } = useSelector((s) => s.cart);
  const { darkMode } = useSelector((s) => s.theme);

  const [searchQuery, setSearchQuery] = useState('');
  const [showLocMenu, setShowLocMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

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
    <header className="sticky top-0 z-40 bg-cravely-cream/95 dark:bg-[#191614]/95 backdrop-blur-md border-b border-stone-200/70 dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/" className="shrink-0">
            <CravelyLogo size="sm" />
          </Link>

          {/* Location Selector */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setShowLocMenu((v) => !v)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#24201D] border border-stone-200 dark:border-stone-800 text-xs font-semibold hover:border-[#FF642D] transition max-w-[230px]"
            >
              <MapPin className="w-4 h-4 text-[#FF642D] shrink-0" />
              <span className="truncate">{location?.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            </button>
            {showLocMenu && (
              <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-[#24201D] rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800 p-2 z-50">
                <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Select Delivery Area
                </p>
                {PRESET_LOCATIONS.map((loc) => (
                  <button
                    key={loc.label}
                    onClick={() => {
                      dispatch(setLocation(loc));
                      setShowLocMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 hover:bg-[#FF642D]/10 ${
                      location?.label === loc.label ? 'text-[#FF642D] font-bold' : ''
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{loc.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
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
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {PRESET_LOCATIONS.map((loc) => (
              <button
                key={loc.label}
                onClick={() => {
                  dispatch(setLocation(loc));
                  setMobileMenu(false);
                }}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium border ${
                  location?.label === loc.label
                    ? 'border-[#FF642D] bg-[#FF642D]/10 text-[#FF642D]'
                    : 'border-stone-200 dark:border-stone-800'
                }`}
              >
                {loc.label.split(',')[0]}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
