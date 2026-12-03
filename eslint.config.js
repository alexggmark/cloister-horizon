import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', '.shopify/', 'design/'] },
  js.configs.recommended,
  {
    files: ['assets/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, Shopify: 'readonly', Theme: 'readonly' },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      eqeqeq: ['error', 'smart'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['*.js', 'tools/**/*.js'],
    languageOptions: { sourceType: 'module', globals: globals.node },
  },
];
