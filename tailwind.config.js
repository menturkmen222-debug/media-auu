/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            colors: {
                'mspaint-bg': '#FFFFFF',
                'mspaint-stroke': '#000000',
                'mspaint-blue': '#0000FF',
                'mspaint-red': '#FF0000',
                'sky-gradient-top': '#87CEEB',
                'sky-gradient-bottom': '#E0F4FF',
            },
            fontFamily: {
                'comic': ['"Comic Sans MS"', '"Comic Neue"', 'cursive'],
            },
        },
    },
    plugins: [],
};
