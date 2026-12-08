import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist Variable', 'Arial', 'sans-serif'],
        display: ['Kanit', 'Arial', 'sans-serif'],
      },
    },
  },
} satisfies Config;
