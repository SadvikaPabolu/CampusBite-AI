/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#FC8019",
          orangeDark: "#E66B04",
          cream: "#FFF9F2",
          charcoal: "#1C1E21",
          slate: "#282C3F",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 20px -2px rgba(28, 30, 33, 0.06), 0 2px 6px -1px rgba(28, 30, 33, 0.03)",
        glow: "0 10px 30px -5px rgba(252, 128, 25, 0.28)",
      },
    },
  },
  plugins: [],
};
