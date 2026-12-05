import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Sparkles } from 'lucide-react';
import CravelyLogo from '../components/CravelyLogo';
import {
  loginUser,
  registerUser,
  clearAuthError,
} from '../store/authSlice';
import { fetchCart } from '../store/cartSlice';
import api from '../api/client';

export default function AuthPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const [mode, setMode] = useState('login'); // login | register | forgot
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const finishAuth = () => {
    dispatch(fetchCart());
    navigate('/');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ identifier, password }));
    if (res.meta.requestStatus === 'fulfilled') finishAuth();
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const res = await dispatch(registerUser({ name, email, phone, password }));
    if (res.meta.requestStatus === 'fulfilled') finishAuth();
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!resetToken) {
      const res = await api.post('/auth/forgot-password', { email });
      const tok = res.data.data?.devResetToken;
      if (tok) setResetToken(tok);
      setStatusMsg(tok ? `Reset token generated (Dev: ${tok})` : res.data.message);
    } else {
      await api.post('/auth/reset-password', { token: resetToken, password });
      setStatusMsg('Password updated! You can sign in now.');
      setMode('login');
      setResetToken('');
    }
  };

  const fillDemoCustomer = () => {
    setMode('login');
    setIdentifier('customer@cravely.app');
    setPassword('Cravely@123');
    dispatch(clearAuthError());
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white dark:bg-[#24201D] rounded-3xl p-7 sm:p-8 border border-stone-200/80 dark:border-stone-800 shadow-warm space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <CravelyLogo size="md" showTagline />
          </div>
          <h1 className="text-xl font-extrabold pt-2">
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Create your Cravely account'}
            {mode === 'forgot' && 'Reset your password'}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-stone-100 dark:bg-stone-800 text-xs font-bold">
          {['login', 'register'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setMode(tab);
                dispatch(clearAuthError());
              }}
              className={`py-2 rounded-xl capitalize transition ${
                mode === tab ? 'bg-white dark:bg-[#24201D] text-[#FF642D] shadow-sm' : 'text-stone-500'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {(error || statusMsg) && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold ${
              error
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {error || statusMsg}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Email or phone number"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <div className="flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={fillDemoCustomer}
                className="text-[#FF642D] font-bold inline-flex items-center gap-1 hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" /> Fill Demo Customer
              </button>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-stone-500 hover:text-[#FF642D] font-semibold"
              >
                Forgot password?
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/25"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="relative">
              <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Registered email address"
              className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
            />
            {resetToken && (
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password"
                className="w-full px-4 py-3 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-sm"
              />
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FF642D] text-white font-bold text-sm"
            >
              {resetToken ? 'Update Password' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
