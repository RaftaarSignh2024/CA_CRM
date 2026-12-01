/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f5f7fb',
          100: '#edf1f7',
          200: '#d7e0ee',
          300: '#b3c3dd',
          400: '#7f9ac4',
          500: '#5878ad',
          600: '#3f5b8e',
          700: '#324a74',
          800: '#2d4163',
          900: '#283652',
          950: '#151e32',
        },
      },
      boxShadow: {
        card: '0 1px 0 rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.06)',
        cardDark: '0 1px 0 rgba(2, 6, 23, 0.5), 0 12px 28px rgba(2, 6, 23, 0.45)',
      },
    },
  },
  plugins: [],
}

