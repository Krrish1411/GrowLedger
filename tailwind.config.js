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
        // Calm Money v2/v3 Semantic Theme Tokens
        bg: 'var(--bg)',
        ink: 'var(--ink)',
        moss: 'var(--bg)',
        ground: 'var(--bg)',
        card: 'var(--card)',
        card2: 'var(--card-2)',
        surface: 'var(--card)',
        'surface-2': 'var(--card-2)',
        muted: 'var(--muted)',
        line: 'var(--line)',

        // Emerald / Pine (or Neel / Gulal / Custom primary accent)
        pine: {
          DEFAULT: 'var(--pine)',
          strong: 'var(--pine-strong)',
          soft: 'var(--pine-soft)',
          text: 'var(--pine-text)',
          50: 'var(--pine-soft)',
          100: 'var(--pine-soft)',
          200: 'color-mix(in srgb, var(--pine) 25%, var(--card))',
          300: 'color-mix(in srgb, var(--pine) 45%, var(--card))',
          400: 'var(--pine)',
          500: 'var(--pine)',
          600: 'var(--pine)',
          700: 'var(--pine-strong)',
          800: 'var(--pine-strong)',
          900: 'var(--pine-strong)',
          950: 'var(--pine-soft)',
        },
        'on-accent': 'var(--on-accent, #ffffff)',

        // Marigold / Amber (Attention / Commitments / Alerts)
        mari: {
          DEFAULT: 'var(--mari)',
          soft: 'var(--mari-soft)',
          text: 'var(--mari-text)',
          50: 'var(--mari-soft)',
          100: 'var(--mari-soft)',
          200: '#f9dea6',
          300: '#f3c76f',
          400: '#eda82c',
          500: 'var(--mari)',
          600: '#c47a05',
          700: 'var(--mari-text)',
          800: '#6f4708',
          900: 'var(--mari-soft)',
          950: 'var(--mari-soft)',
        },

        // Flare / Rose (Debt / Overdue / Outflows)
        flare: {
          DEFAULT: 'var(--flare)',
          soft: 'var(--flare-soft)',
          text: 'var(--flare-text)',
          50: 'var(--flare-soft)',
          100: 'var(--flare-soft)',
          200: '#f7c2cb',
          300: '#f097a8',
          400: '#e56782',
          500: 'var(--flare)',
          600: 'var(--flare-text)',
          700: '#962a3d',
          800: '#7a2232',
          900: 'var(--flare-soft)',
          950: 'var(--flare-soft)',
        },

        // Sky / Blue (Custodial / People / Lent / Borrowed)
        skyx: {
          DEFAULT: 'var(--sky)',
          soft: 'var(--sky-soft)',
          text: 'var(--sky-text)',
          50: '#f0f7fc',
          100: 'var(--sky-soft)',
          200: '#bedef2',
          300: '#91c7e9',
          400: '#5da9dd',
          500: 'var(--sky)',
          600: '#2273a8',
          700: 'var(--sky-text)',
          800: '#164869',
          900: '#123953',
          950: '#0a2131',
        },

        // Legacy dark surface aliases mapped to Calm Money semantic tokens
        navy: {
          700: 'var(--line)',
          750: 'var(--card-2)',
          800: 'var(--card-2)',
          900: 'var(--bg)',
        },

        // Legacy brand accent aliases mapped to active primary accent tokens
        brand: {
          DEFAULT: 'var(--pine)',
          50: 'var(--pine-soft)',
          100: 'var(--pine-soft)',
          200: 'color-mix(in srgb, var(--pine) 25%, var(--card))',
          300: 'color-mix(in srgb, var(--pine) 45%, var(--card))',
          400: 'var(--pine-text)',
          500: 'var(--pine)',
          600: 'var(--pine)',
          700: 'var(--pine-strong)',
          950: 'var(--pine-soft)',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        body: ['"IBM Plex Sans Variable"', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['"IBM Plex Sans Variable"', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
      transitionDuration: {
        1: '150ms',
        2: '240ms',
        3: '400ms',
        120: '150ms',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 0.9, 0.3, 1)',
        inout: 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      boxShadow: {
        '2xs': '0 1px 2px rgba(23, 37, 29, 0.04)',
        'xs': '0 1px 2px rgba(23, 37, 29, 0.05)',
        'card': 'var(--shadow)',
        'hero': '0 18px 44px -18px rgba(7, 39, 30, 0.55)',
        'btn': '0 1px 2px rgba(8, 45, 34, 0.15)',
        'card-light': '0 1px 2px rgba(23, 37, 29, 0.05), 0 12px 32px -20px rgba(23, 37, 29, 0.28)',
        'card-dark': '0 0 0 1px rgba(255, 255, 255, 0.04)',
      },
      borderRadius: {
        card: '20px',
        inner: '14px',
        btn: '12px',
        sheet: '24px',
        '2xl': '16px',
        '3xl': '20px',
        '4xl': '24px',
      },
      maxWidth: {
        '8xl': '1536px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}
