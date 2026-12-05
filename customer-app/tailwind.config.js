/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cravely: {
          orange: '#FF642D',
          orangeHover: '#E8531E',
          charcoal: '#292522',
          cream: '#FFF9F3',
          yellow: '#FFC857',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 8px 30px -6px rgba(41, 37, 34, 0.08)',
      },
    },
  },
  plugins: [],
};
