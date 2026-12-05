import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle } from 'lucide-react';
import { addCartItem, dismissConflict } from '../store/cartSlice';

export default function CartConflictModal() {
  const dispatch = useDispatch();
  const { conflictPayload, cart } = useSelector((s) => s.cart);

  if (!conflictPayload) return null;

  const handleReplace = () => {
    dispatch(addCartItem({ ...conflictPayload, replaceCart: true }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#24201D] max-w-md w-full rounded-3xl p-6 shadow-2xl border border-stone-200 dark:border-stone-800">
        <div className="w-12 h-12 rounded-2xl bg-[#FFC857]/25 text-[#FF642D] flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold mb-2">Replace items in your cart?</h3>
        <p className="text-sm text-stone-600 dark:text-stone-400 mb-6">
          Your cart currently has dishes from{' '}
          <span className="font-semibold text-cravely-charcoal dark:text-white">
            {cart?.restaurant?.name || 'another restaurant'}
          </span>
          . Do you want to clear it and add this item instead?
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => dispatch(dismissConflict())}
            className="flex-1 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 font-semibold text-sm hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            Keep Existing
          </button>
          <button
            onClick={handleReplace}
            className="flex-1 py-2.5 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm"
          >
            Start Fresh
          </button>
        </div>
      </div>
    </div>
  );
}
