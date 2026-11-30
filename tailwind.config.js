/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        // warm neutral canvas + one calm accent
        canvas: { DEFAULT: '#F6F5F2', dark: '#0E1116' },
        surface: { DEFAULT: '#FFFFFF', dark: '#161B22', muted: '#FBFAF8', muteddark: '#1B222C' },
        line: { DEFAULT: '#E6E3DD', dark: '#262D37', strong: '#8A8378', strongdark: '#6B7686' },
        ink: { DEFAULT: '#1F2328', soft: '#57606A', dark: '#E6EDF3', softdark: '#9DA7B3' },
        accent: { DEFAULT: '#4F46E5', soft: '#EEF0FF', dark: '#8B93FF', softdark: '#1E2147' },
        focus: { DEFAULT: '#4F46E5', dark: '#A5ABFF' },
        mark: { DEFAULT: '#FEF0C7', dark: '#4A3B1A' },
        ok: { DEFAULT: '#1F7A4D', soft: '#E8F5EE', dark: '#6DD3A0', softdark: '#123326' },
        warn: { DEFAULT: '#9A5B00', soft: '#FFF4E5', dark: '#F5C26B', softdark: '#3A2A12' },
        danger: { DEFAULT: '#B42318', soft: '#FEECEB', dark: '#FF9B92', softdark: '#3A1A18' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)',
        pop: '0 8px 24px rgba(16,24,40,.12)',
        sheet: '0 -8px 32px rgba(16,24,40,.16)',
      },
      maxWidth: { shell: '80rem', prose: '65ch' },
      zIndex: { header: '30', popover: '40', dialog: '50', toast: '60' },
    },
  },
  plugins: [],
}
