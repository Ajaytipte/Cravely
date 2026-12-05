import { useState } from 'react';
import { Store, Sparkles } from 'lucide-react';
import api from '../api/client';

export default function PartnerAuth({ onSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [restName, setRestName] = useState('');
  const [cuisines, setCuisines] = useState('North Indian, Biryani');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [fssaiLicense, setFssaiLicense] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = isRegister
        ? await api.post('/auth/register', {
            name,
            email,
            phone,
            password,
            role: 'restaurant_owner',
            restaurantDetails: {
              name: restName,
              cuisines: cuisines.split(',').map((s) => s.trim()).filter(Boolean),
              addressLine1,
              city,
              phone,
              fssaiLicense,
            },
          })
        : await api.post('/auth/login', { identifier: email, password });

      if (res.data.data.user.role !== 'restaurant_owner' && res.data.data.user.role !== 'admin') {
        setError('Please sign in with a Restaurant Partner account.');
        setLoading(false);
        return;
      }

      localStorage.setItem('cravely_partner_token', res.data.data.token);
      onSuccess(res.data.data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setIsRegister(false);
    setEmail('partner2@cravely.app');
    setPassword('Cravely@123');
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FFF9F3]">
      <div className="w-full max-w-lg bg-white rounded-3xl p-8 border border-stone-200 shadow-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FF642D] text-white flex items-center justify-center shadow">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">
              Crave<span className="text-[#FF642D]">ly</span> Partner
            </h1>
            <p className="text-xs text-stone-500">Restaurant Kitchen & Order Portal</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-stone-100 text-xs font-bold">
          <button
            type="button"
            onClick={() => setIsRegister(false)}
            className={`py-2 rounded-xl ${!isRegister ? 'bg-white text-[#FF642D] shadow-sm' : 'text-stone-500'}`}
          >
            Partner Login
          </button>
          <button
            type="button"
            onClick={() => setIsRegister(true)}
            className={`py-2 rounded-xl ${isRegister ? 'bg-white text-[#FF642D] shadow-sm' : 'text-stone-500'}`}
          >
            Register Restaurant
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Owner Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
                <input
                  required
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <input
                required
                placeholder="Restaurant Name"
                value={restName}
                onChange={(e) => setRestName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
              <input
                placeholder="Cuisines (comma separated)"
                value={cuisines}
                onChange={(e) => setCuisines(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Street Address"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
                <input
                  required
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
                />
              </div>
              <input
                placeholder="FSSAI License Number"
                value={fssaiLicense}
                onChange={(e) => setFssaiLicense(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
              />
            </>
          )}

          <input
            type="email"
            required
            placeholder="Partner Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm"
          />

          {!isRegister && (
            <button
              type="button"
              onClick={fillDemo}
              className="text-xs font-bold text-[#FF642D] inline-flex items-center gap-1 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" /> Fill Demo Partner (Crust & Crumb)
            </button>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/25"
          >
            {loading ? 'Please wait...' : isRegister ? 'Submit for Admin Approval' : 'Sign In to Kitchen'}
          </button>
        </form>
      </div>
    </div>
  );
}
