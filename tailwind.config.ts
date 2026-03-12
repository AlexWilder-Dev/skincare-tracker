import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        skin: {
          bg:        '#0c1614',
          bg2:       '#111e1b',
          bg3:       '#172420',
          card:      '#1a2b27',
          card2:     '#1f3330',
          border:    '#2a3d39',
          teal:      '#3dd9b3',
          'teal-dim':'#2aaa8a',
          amber:     '#f0c060',
          'amber-dim':'#c49a40',
          red:       '#e05555',
          'red-dim': '#a83c3c',
          text:      '#e8f0ee',
          text2:     '#8aa89f',
          text3:     '#4d6b63',
        },
      },
      fontFamily: {
        serif: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans:  ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
