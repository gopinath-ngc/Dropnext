import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dn: {
          navy: '#111A3A',
          blue: '#3978F6',
          'blue-hover': '#2B64DC',
          purple: '#7050E8',
          'purple-soft': '#EFEBFD',
          bg: '#F5F7FF',
          surface: '#FFFFFF',
          'surface-muted': '#EDF1FC',
          ink: '#17203D',
          muted: '#68728C',
          border: '#DCE3F5',
          success: '#19B985',
          warning: '#F5A623',
          error: '#E45858',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Manrope', 'Inter', 'sans-serif'],
        heading: ['Manrope', '"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 10px 30px -10px rgba(17, 26, 58, 0.08), 0 2px 6px -1px rgba(17, 26, 58, 0.04)',
        'editorial-lg': '0 22px 50px -16px rgba(17, 26, 58, 0.14), 0 6px 16px -4px rgba(57, 120, 246, 0.08)',
        'blue-glow': '0 12px 28px -8px rgba(57, 120, 246, 0.38)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
