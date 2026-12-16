// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const stylistic = require('@stylistic/eslint-plugin');
const unusedImports = require('eslint-plugin-unused-imports');

const declarations = ['const', 'let', 'var'];
const blocks = ['if', 'for', 'while', 'switch', 'try'];

module.exports = defineConfig([
	{
		files: ['**/*.ts'],
		extends: [
			eslint.configs.recommended,
			tseslint.configs.recommended,
			tseslint.configs.stylistic,
			angular.configs.tsRecommended,
		],
		processor: angular.processInlineTemplates,
		languageOptions: {
			parserOptions: { project: ['./tsconfig.app.json', './tsconfig.spec.json'], tsconfigRootDir: __dirname },
		},
		plugins: { '@stylistic': stylistic, 'unused-imports': unusedImports },
		rules: {
			curly: ['error', 'all'],
			'prefer-const': 'error',
			'@stylistic/padding-line-between-statements': [
				'error',
				{ blankLine: 'always', prev: '*', next: [...blocks, 'return', ...declarations] },
				{ blankLine: 'always', prev: [...blocks, ...declarations], next: '*' },
				{ blankLine: 'any', prev: declarations, next: declarations },
			],
			'@typescript-eslint/no-unused-vars': 'off',
			'unused-imports/no-unused-imports': 'error',
			'unused-imports/no-unused-vars': [
				'warn',
				{
					args: 'all',
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_',
					destructuredArrayIgnorePattern: '^_',
				},
			],

			eqeqeq: ['warn', 'always'],
			'no-console': ['warn', { allow: ['error'] }],
			'id-length': ['warn', { min: 3, properties: 'never', exceptions: ['i', 'j', 'x', 'y', 'dx', 'dy', '_'] }],
			'max-depth': ['warn', 3],
			'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
			'max-lines-per-function': ['warn', { max: 50, skipBlankLines: true, skipComments: true }],
			complexity: ['warn', 10],
			'@typescript-eslint/max-params': ['warn', { max: 3 }],
			'@typescript-eslint/explicit-member-accessibility': [
				'warn',
				{ accessibility: 'explicit', overrides: { constructors: 'off' } },
			],
			'@typescript-eslint/member-ordering': [
				'warn',
				{
					default: [
						'static-field',
						'instance-field',
						'constructor',
						'public-method',
						'protected-method',
						'private-method',
					],
				},
			],
			'@typescript-eslint/explicit-function-return-type': 'warn',
			'@typescript-eslint/no-explicit-any': 'warn',
			'@typescript-eslint/no-unsafe-argument': 'warn',
			'@typescript-eslint/no-unsafe-assignment': 'warn',
			'@typescript-eslint/no-unsafe-call': 'warn',
			'@typescript-eslint/no-unsafe-member-access': 'warn',
			'@typescript-eslint/no-unsafe-return': 'warn',
			'@typescript-eslint/no-unsafe-type-assertion': 'warn',
			'@typescript-eslint/no-floating-promises': 'warn',
			'@typescript-eslint/no-deprecated': 'warn',
			'@typescript-eslint/no-non-null-assertion': 'warn',
			'@typescript-eslint/consistent-type-assertions': ['warn', { assertionStyle: 'never' }],
			'no-restricted-syntax': [
				'warn',
				{
					selector: 'PropertyDefinition[definite=true], VariableDeclarator[definite=true]',
					message: 'Initialise the value or allow null instead of asserting it with !.',
				},
			],

			'@angular-eslint/prefer-inject': 'warn',
			'@angular-eslint/directive-selector': ['warn', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
			'@angular-eslint/component-selector': ['warn', { type: 'element', prefix: 'app', style: 'kebab-case' }],
			'@angular-eslint/no-empty-lifecycle-method': 'warn',
			'@typescript-eslint/no-empty-function': 'warn',
			'@typescript-eslint/prefer-for-of': 'warn',
			'@angular-eslint/prefer-standalone': 'off',
			'@angular-eslint/prefer-on-push-component-change-detection': 'off',
		},
	},
	{
		files: [
			'src/environments/environment.prod.ts',
			'src/app/model/chart/chart-data.ts',
			'src/app/model/supply/supply.ts',
			'src/app/model/workstation/workstation.ts',
		],
		extends: [tseslint.configs.disableTypeChecked],
		languageOptions: { parserOptions: { project: false } },
		rules: { '@typescript-eslint/no-deprecated': 'off' },
	},
	{
		files: ['**/*.spec.ts'],
		rules: {
			'max-lines': 'off',
			'max-lines-per-function': 'off',
			complexity: 'off',
		},
	},
	{
		files: ['**/*.html'],
		extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
		rules: {
			'max-lines': ['warn', { max: 400, skipBlankLines: true, skipComments: true }],
			'@angular-eslint/template/prefer-self-closing-tags': 'error',
			'@angular-eslint/template/eqeqeq': 'warn',
			'@angular-eslint/template/no-call-expression': ['warn', { allowList: [] }],
			'@angular-eslint/template/click-events-have-key-events': 'warn',
			'@angular-eslint/template/interactive-supports-focus': 'warn',
			'@angular-eslint/template/label-has-associated-control': 'warn',
			'@angular-eslint/template/prefer-control-flow': 'off',
		},
	},
]);
