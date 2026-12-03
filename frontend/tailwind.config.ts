import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';
import defaultTheme from 'tailwindcss/defaultTheme';

// Texto de la app un 10% más grande: escala todas las clases text-* sin tocar espacios ni colores.
const TEXT_SCALE = 1.1;
const scaleRem = (value: string) => `${(parseFloat(value) * TEXT_SCALE).toFixed(4)}rem`;
// Los line-height sin unidad (por ejemplo "1") deben conservarse como proporción.
const scaleLineHeight = (value: string) =>
  /^[\d.]+$/.test(value.trim()) ? value : scaleRem(value);
const scaledFontSize = Object.fromEntries(
  Object.entries(defaultTheme.fontSize).map(([name, [size, options]]) => {
    const { lineHeight, ...rest } = options as { lineHeight?: string; letterSpacing?: string };
    return [
      name,
      [
        scaleRem(size),
        { ...rest, lineHeight: lineHeight ? scaleLineHeight(lineHeight) : undefined },
      ],
    ];
  }),
) as Record<string, [string, { lineHeight?: string }]>;

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/presentation/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    fontSize: scaledFontSize,
    extend: {
      colors: {
        brand: {
          DEFAULT: '#E6007E',
          hover: '#C9006E',
        },
        semantic: {
          urgent: '#DC2626',
          alert: '#F97316',
          scheduled: '#2563EB',
          waiting: '#D97706',
          success: '#059669',
          unassigned: '#7C3AED',
          neutral: '#64748B',
        },
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [animate],
};
export default config;
