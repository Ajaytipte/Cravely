import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { User, MapPin, Trash2, CheckCircle2 } from 'lucide-react';
import api from '../api/client';
import { setUser } from '../store/authSlice';

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useSelector((s) => s.auth);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setLoadingAddresses(true);
    api
      .get('/addresses')
      .then((res) => setAddresses(res.data.data.addresses || []))
      .catch(() => {})
      .finally(() => setLoadingAddresses(false));
  }, [user, token, navigate]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const res = await api.put('/auth/profile', { name, phone });
    dispatch(setUser(res.data.data.user));
    setSavedMsg('Profile updated!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a._id !== id));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold">Profile & Addresses</h1>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-4"
      >
        <h2 className="font-extrabold text-lg flex items-center gap-2">
          <User className="w-5 h-5 text-[#FF642D]" /> Personal Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-stone-400">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-stone-400">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
          >
            Save Changes
          </button>
          {savedMsg && (
            <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> {savedMsg}
            </span>
          )}
        </div>
      </form>

      <div className="bg-white dark:bg-[#24201D] rounded-3xl p-6 border border-stone-200/70 dark:border-stone-800 space-y-4">
        <h2 className="font-extrabold text-lg flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#FF642D]" /> Saved Delivery Addresses
        </h2>
        {loadingAddresses ? (
          <p className="text-sm text-stone-400">Loading saved addresses...</p>
        ) : addresses.length === 0 ? (
          <p className="text-sm text-stone-500">No saved addresses yet. Add one during checkout.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className="p-4 rounded-2xl border border-stone-200 dark:border-stone-700 flex justify-between gap-3"
              >
                <div>
                  <span className="px-2 py-0.5 rounded bg-[#FFC857]/25 text-[11px] font-bold">
                    {addr.label}
                  </span>
                  <p className="font-semibold text-sm mt-1.5">{addr.line1}</p>
                  <p className="text-xs text-stone-400">
                    {addr.city} - {addr.pincode}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteAddress(addr._id)}
                  className="text-rose-500 hover:text-rose-700 self-start p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
