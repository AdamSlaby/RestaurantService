/** @type {import('stylelint').Config} */
export default {
	extends: ['stylelint-config-standard-scss'],
	defaultSeverity: 'warning',
	rules: {
		'unit-disallowed-list': [
			['px'],
			{
				ignoreProperties: {
					px: [
						'/^border(-(top|right|bottom|left))?(-width)?$/',
						'outline-width',
						'box-shadow',
						'/^--shadow-/',
					],
				},
				ignoreMediaFeatureNames: {
					px: ['width', 'min-width', 'max-width', 'height', 'min-height', 'max-height'],
				},
			},
		],
		'color-no-hex': true,
		'color-named': 'never',
		'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch'],
		'declaration-property-value-disallowed-list': {
			'font-family': ['/^(?!var\\(--font-)/'],
			font: ['/^(?!var\\()/'],
		},
		'declaration-no-important': true,
		'property-disallowed-list': ['float', 'clear'],
	},
	overrides: [
		{
			files: ['src/styles.scss', 'src/styles/**/*.scss'],
			rules: {
				'selector-max-type': [0, { ignoreTypes: ['html', 'body'] }],
			},
		},
		{
			files: ['src/styles/_tokens.scss'],
			rules: {
				'color-no-hex': null,
				'color-named': null,
				'function-disallowed-list': null,
				'declaration-property-value-disallowed-list': null,
			},
		},
		{
			files: ['src/styles/_breakpoints.scss'],
			rules: {
				'unit-disallowed-list': null,
			},
		},
	],
};
