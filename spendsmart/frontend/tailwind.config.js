/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#080A0F',
          900: '#0B0E14',
          850: '#10141D',
          800: '#141924',
          750: '#1A2130',
          700: '#232D42',
          600: '#334155',
        },
        fintech: {
          purple: '#8B5CF6',
          purpleLight: '#A78BFA',
          cyan: '#06B6D4',
          cyanLight: '#22D3EE',
          emerald: '#10B981',
          emeraldLight: '#34D399',
          rose: '#F43F5E',
          blue: '#3B82F6',
          amber: '#F59E0B',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow-purple': '0 0 25px -5px rgba(139, 92, 246, 0.25)',
        'glow-cyan': '0 0 25px -5px rgba(6, 182, 212, 0.25)',
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.25)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.45)',
      }
    },
  },
  plugins: [],
}
