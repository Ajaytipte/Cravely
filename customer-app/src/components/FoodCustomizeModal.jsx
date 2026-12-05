import { useState } from 'react';
import { X, Plus, Minus } from 'lucide-react';
import { VegBadge } from './RestaurantCard';

export default function FoodCustomizeModal({ item, onClose, onAdd }) {
  const [selectedVariant, setSelectedVariant] = useState(
    item.variants?.length > 0 ? item.variants[0].name : ''
  );
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [quantity, setQuantity] = useState(1);

  const toggleAddon = (name) => {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const basePrice = (() => {
    if (selectedVariant && item.variants?.length > 0) {
      const v = item.variants.find((x) => x.name === selectedVariant);
      if (v) return v.price;
    }
    return item.discountPrice && item.discountPrice > 0 ? item.discountPrice : item.price;
  })();

  const addonsSum = (item.addons || [])
    .filter((a) => selectedAddons.includes(a.name))
    .reduce((sum, a) => sum + a.price, 0);

  const totalPrice = (basePrice + addonsSum) * quantity;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white dark:bg-[#24201D] w-full max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-stone-200 dark:border-stone-800">
        <div className="flex items-center justify-between p-5 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <VegBadge isVeg={item.isVeg} />
            <h3 className="font-bold text-lg">{item.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center hover:bg-stone-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-5">
          {item.description && (
            <p className="text-sm text-stone-500 dark:text-stone-400">{item.description}</p>
          )}

          {item.variants?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2.5">
                Choose Portion / Size
              </h4>
              <div className="space-y-2">
                {item.variants.map((v) => (
                  <label
                    key={v.name}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                      selectedVariant === v.name
                        ? 'border-[#FF642D] bg-[#FF642D]/5'
                        : 'border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="variant"
                        checked={selectedVariant === v.name}
                        onChange={() => setSelectedVariant(v.name)}
                        className="accent-[#FF642D]"
                      />
                      <span className="font-medium text-sm">{v.name}</span>
                    </div>
                    <span className="font-bold text-sm">₹{v.price}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {item.addons?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2.5">
                Add-ons (Optional)
              </h4>
              <div className="space-y-2">
                {item.addons.map((a) => (
                  <label
                    key={a.name}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                      selectedAddons.includes(a.name)
                        ? 'border-[#FF642D] bg-[#FF642D]/5'
                        : 'border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedAddons.includes(a.name)}
                        onChange={() => toggleAddon(a.name)}
                        className="accent-[#FF642D] w-4 h-4"
                      />
                      <VegBadge isVeg={a.isVeg !== false} />
                      <span className="font-medium text-sm">{a.name}</span>
                    </div>
                    <span className="font-semibold text-sm">+₹{a.price}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-4 bg-stone-50 dark:bg-stone-900/50">
          <div className="flex items-center gap-3 bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 px-2 py-1">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-1.5 hover:text-[#FF642D]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-bold text-sm w-5 text-center">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="p-1.5 hover:text-[#FF642D]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() =>
              onAdd({
                foodItemId: item._id,
                quantity,
                variantName: selectedVariant,
                addonNames: selectedAddons,
              })
            }
            className="flex-1 py-3 px-5 rounded-xl bg-[#FF642D] hover:bg-[#E8531E] text-white font-bold text-sm shadow-lg shadow-[#FF642D]/25 transition"
          >
            Add Item • ₹{totalPrice}
          </button>
        </div>
      </div>
    </div>
  );
}
