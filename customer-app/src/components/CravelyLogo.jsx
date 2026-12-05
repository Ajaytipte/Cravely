export default function CravelyLogo({ size = 'md', showTagline = false, light = false }) {
  const sizes = {
    sm: { box: 'w-8 h-8', text: 'text-xl' },
    md: { box: 'w-10 h-10', text: 'text-2xl' },
    lg: { box: 'w-12 h-12', text: 'text-3xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${s.box} rounded-2xl bg-gradient-to-br from-[#FF642D] to-[#FF8A3D] flex items-center justify-center shadow-md shadow-[#FF642D]/25`}
      >
        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
          <path
            d="M18 5C13.5 9.5 10 13.5 10 19.5C10 24.2 13.6 28 18 28C22.4 28 26 24.2 26 19.5C26 16.3 24.5 13.4 22.7 11.2C22.3 13.5 21 15 19.5 15.6C20.5 12.2 19.6 8.3 18 5Z"
            fill="#FFF9F3"
          />
          <circle cx="18" cy="21" r="3" fill="#FFC857" />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`${s.text} font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-cravely-charcoal dark:text-white'
          }`}
        >
          Crave<span className="text-[#FF642D]">ly</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium tracking-wide text-stone-500 dark:text-stone-400">
            Good food. Great cravings.
          </p>
        )}
      </div>
    </div>
  );
}
