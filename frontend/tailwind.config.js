/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			fontFamily: {
				serif: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
				sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif']
			},
			colors: {
				linen: '#FBF6EE',
				parchment: '#F3EBDC',
				sand: '#E9DEC7',
				ink: '#4A3F35',
				fawn: '#8A7A68',
				clay: {
					50: '#FBF1EC',
					100: '#F5E1D6',
					300: '#E3B8A4',
					500: '#C4805E',
					700: '#9C5D40'
				},
				sage: {
					50: '#F1F3EC',
					100: '#E4EADA',
					300: '#BECDA9',
					500: '#87996E',
					700: '#5F7049'
				},
				rosewood: {
					50: '#F8EEEC',
					100: '#F0DBD6',
					300: '#DCADA3',
					500: '#B97668',
					700: '#8C5148'
				},
				honey: {
					50: '#FBF3E3',
					100: '#F4E2B8',
					300: '#E4C377',
					500: '#C99A3E'
				}
			},
			boxShadow: {
				soft: '0 1px 2px rgba(74, 63, 53, 0.06), 0 4px 12px rgba(74, 63, 53, 0.06)',
				lift: '0 2px 4px rgba(74, 63, 53, 0.08), 0 8px 20px rgba(74, 63, 53, 0.10)'
			}
		}
	},
	plugins: []
};
