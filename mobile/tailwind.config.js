/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
        secondary: {
          500: '#10B981',
          600: '#059669',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          alt: '#F3F4F6',
        },
        warning: '#F59E0B',
        success: '#16A34A',
        error: '#DC2626',
        info: '#0EA5E9',
      }
    },
  },
  plugins: [],
}
