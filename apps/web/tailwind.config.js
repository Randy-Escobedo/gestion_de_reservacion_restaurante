/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'Arial', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#FF8200',
          50: '#FFF3E6',
          100: '#FFE7CC',
          200: '#FFCF99',
          300: '#FFB766',
          400: '#FF9F33',
          500: '#FF8200',
          600: '#E67300',
          700: '#CC6600',
          800: '#B35900',
          900: '#8C4700',
        },
        cream: {
          DEFAULT: '#F1E0C8',
          50: '#FFF8EF',
          100: '#FAF1E5',
          200: '#F6E8D6',
          300: '#F1E0C8',
          400: '#E8D1AE',
          500: '#DCBE92',
          600: '#CFAE7D',
          700: '#B99664',
          800: '#9E7D51',
          900: '#7D5E3B',
        },
        success: {
          DEFAULT: '#10B981',
        },
        warning: {
          DEFAULT: '#F59E0B',
        },
        danger: {
          DEFAULT: '#EF4444',
        },
      },
    },
  },
  plugins: [],
};
