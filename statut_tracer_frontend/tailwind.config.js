/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#17145A',
          50: '#F5F4FB',
          100: '#EAE8F7',
          200: '#D4D1EE',
          300: '#B5B2E0',
          600: '#3D379E',
          700: '#2E2982',
          800: '#1E1A66',
          900: '#17145A',
          950: '#0F0D3E',
        },
        coral: {
          DEFAULT: '#FF6B3D',
          50: '#FFF2EE',
          500: '#FF6B3D',
          600: '#F25627',
          700: '#D94317',
        },
        amberwarm: {
          DEFAULT: '#FBBF24',
          50: '#FFFBEB',
          400: '#FBBF24',
          500: '#F59E0B',
        },
        lavender: {
          border: '#D5D4EE',
          surface: '#F7F7FC',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
