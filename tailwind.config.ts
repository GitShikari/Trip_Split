import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          indigo: '#1E1B4B',
          saffron: '#F97316',
          terracotta: '#EA580C',
          teal: '#0D9488',
          cream: '#FFFBF5',
        },
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(15, 23, 42, 0.08)',
        elevated: '0 12px 36px -8px rgba(30, 27, 75, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
