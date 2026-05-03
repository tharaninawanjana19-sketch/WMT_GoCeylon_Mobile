/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("nativewind/preset")],
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: '#005C97',
        primaryDark: '#003B63',
        secondary: '#FF6B35',
        secondaryLight: '#FF8C61',
        tertiary: '#2A9D8F',
        background: '#F8F9FA',
        surface: '#FFFFFF',
        textPrimary: '#212529',
        textSecondary: '#6C757D',
        border: '#E9ECEF',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Or 'Plus Jakarta Sans'
      }
    },
  },
  plugins: [],
}

