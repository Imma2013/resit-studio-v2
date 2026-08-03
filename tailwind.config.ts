import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
        dark: {
          bg: '#0B0F17',
          card: '#141B2D',
          hover: '#1E293B',
          border: '#2A364F',
          text: '#F8FAFC',
          muted: '#94A3B8',
        },
        light: {
          bg: '#FAFAF9',
          card: '#FFFFFF',
          hover: '#F3F4F6',
          border: '#E5E7EB',
          text: '#1C1917',
          muted: '#78716C',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
