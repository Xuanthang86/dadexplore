export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ivory: '#FBF7EE', sand: '#F1E8D6', ink: '#1E2A2B', teal: { DEFAULT: '#0F766E', dark: '#0B5A54' }, amber: { DEFAULT: '#D9962B', soft: '#F6E3B8' } },
    fontFamily: { serif: ['Fraunces', 'Georgia', 'serif'], sans: ['Inter', 'system-ui', 'sans-serif'] }
  } },
  plugins: []
}
