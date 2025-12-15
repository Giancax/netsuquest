/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",            // Archivos en la raíz (App.tsx, index.tsx, etc)
    "./components/**/*.{js,ts,jsx,tsx}", // Carpeta components
    "./services/**/*.{js,ts,jsx,tsx}",   // Carpeta services
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}