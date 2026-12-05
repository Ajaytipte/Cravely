import CravelyLogo from './CravelyLogo';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#292522] text-stone-300 mt-16 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <CravelyLogo light showTagline />
          <p className="text-xs text-stone-400 mt-4 leading-relaxed">
            Cravely connects food lovers with neighborhood kitchens and fast, reliable riders.
          </p>
        </div>
        <div>
          <h4 className="text-white font-bold text-sm mb-3">Discover</h4>
          <ul className="space-y-2 text-xs text-stone-400">
            <li><Link to="/restaurants" className="hover:text-[#FF642D]">All Restaurants</Link></li>
            <li><Link to="/restaurants?pureVeg=true" className="hover:text-[#FF642D]">Pure Veg Kitchens</Link></li>
            <li><Link to="/orders" className="hover:text-[#FF642D]">Track Your Order</Link></li>
            <li><Link to="/support" className="hover:text-[#FF642D]">Customer Support</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-bold text-sm mb-3">Cravely Partners</h4>
          <ul className="space-y-2 text-xs text-stone-400">
            <li><a href={import.meta.env.VITE_PARTNER_URL || (import.meta.env.PROD ? 'https://cravely-partner.vercel.app' : 'http://localhost:5174')} target="_blank" rel="noreferrer" className="hover:text-[#FFC857]">Restaurant Partner Portal ↗</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white font-bold text-sm mb-3">Food • Love • Delivery</h4>
          <p className="text-xs text-stone-400">
            Support: <span className="text-white">support@cravely.app</span>
          </p>
          <p className="text-xs text-stone-400 mt-1">
            Helpline: <span className="text-white">+91 80 4567 8900</span>
          </p>
        </div>
      </div>
      <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} Cravely Technologies. Good food. Great cravings.
      </div>
    </footer>
  );
}
