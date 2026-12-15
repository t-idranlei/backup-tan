export default {
    content: [
        "./resources/**/*.blade.php",
        "./resources/**/*.js",
        "./resources/**/*.jsx",
        "./resources/**/*.ts",
        "./resources/**/*.tsx",
    ],
    theme: {
        extend: {
            colors: {
                'navy': '#1e3a5f',
                'primary': '#2563EB',
            },
            fontFamily: {
                'inter': ['Inter', 'sans-serif'],
            }
        },
    },
    plugins: [],
}