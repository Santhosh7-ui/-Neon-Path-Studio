/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                "neon-red": "#ff4d6d",
                "neon-blue": "#247bff",
                "neon-purple": "#a855f7",
                "neon-cyan": "#22d3ee",
                "neon-pink": "#f472b6",
            },
            fontFamily: {
                sans: ["Inter", "system-ui", "sans-serif"],
                mono: ["SF Mono", "Roboto Mono", "monospace"],
            },
        },
    },
    plugins: [],
};
