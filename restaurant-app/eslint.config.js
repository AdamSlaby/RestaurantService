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
			parserOptions: { projectService: true, tsconfigRootDir: __dirname },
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
				'error',
				{
					args: 'all',
					argsIgnorePattern: '^_',
					varsIgnorePattern: '^_',
					caughtErrorsIgnorePattern: '^_',
					destructuredArrayIgnorePattern: '^_',
					ignoreRestSiblings: true,
				},
			],

			eqeqeq: ['error', 'always', { null: 'ignore' }],
			'no-console': 'error',
			'id-length': [
				'error',
				{ min: 3, properties: 'never', exceptions: ['i', 'j', 'x', 'y', 'dx', 'dy', 'id', 'on', '_'] },
			],
			'max-depth': ['error', 3],
			'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
			'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
			complexity: ['error', 10],
			'@typescript-eslint/max-params': ['error', { max: 3 }],
			'@typescript-eslint/explicit-member-accessibility': [
				'error',
				{ accessibility: 'explicit', overrides: { constructors: 'off' } },
			],
			'@typescript-eslint/member-ordering': [
				'error',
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
			'@typescript-eslint/explicit-function-return-type': 'error',
			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/no-unsafe-argument': 'error',
			'@typescript-eslint/no-unsafe-assignment': 'error',
			'@typescript-eslint/no-unsafe-call': 'error',
			'@typescript-eslint/no-unsafe-member-access': 'error',
			'@typescript-eslint/no-unsafe-return': 'error',
			'@typescript-eslint/no-unsafe-type-assertion': 'error',
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/no-deprecated': 'error',
			'@typescript-eslint/no-non-null-assertion': 'error',
			'@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
			'no-restricted-syntax': [
				'error',
				{
					selector: 'PropertyDefinition[definite=true], VariableDeclarator[definite=true]',
					message: 'Initialise the value or allow null instead of asserting it with !.',
				},
			],

			'@angular-eslint/prefer-inject': 'error',
			'@angular-eslint/prefer-host-metadata-property': 'error',
			'@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
			'@angular-eslint/component-selector': [
				'error',
				[
					{ type: 'element', prefix: 'app', style: 'kebab-case' },
					{ type: 'attribute', prefix: 'app', style: 'camelCase' },
				],
			],
			'@angular-eslint/no-empty-lifecycle-method': 'error',
			'@typescript-eslint/no-empty-function': 'error',
			'@typescript-eslint/prefer-for-of': 'error',
			'@angular-eslint/prefer-standalone': 'error',
			'@angular-eslint/prefer-on-push-component-change-detection': ['error', { allowExplicitOnPush: false }],
			'@angular-eslint/prefer-signals': 'error',
		},
	},
	{
		files: ['**/*.spec.ts'],
		rules: {
			'max-lines': 'off',
			'max-lines-per-function': 'off',
			complexity: 'off',
			'@typescript-eslint/max-params': 'off',
		},
	},
	{
		files: ['**/*.html'],
		extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
		rules: {
			'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
			'@angular-eslint/template/prefer-self-closing-tags': 'error',
			'@angular-eslint/template/eqeqeq': ['error', { allowNullOrUndefined: true }],
			'@angular-eslint/template/click-events-have-key-events': 'error',
			'@angular-eslint/template/interactive-supports-focus': 'error',
			'@angular-eslint/template/label-has-associated-control': 'error',
			'@angular-eslint/template/prefer-control-flow': 'error',
			'@angular-eslint/template/no-inline-styles': [
				'error',
				{ allowNgStyle: 'dynamic', allowBindToStyle: 'dynamic' },
			],
		},
	},
]);
