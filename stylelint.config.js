const bem =
  /^((mobile|desktop):)?[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$/;

/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  allowEmptyInput: true,
  rules: {
    'selector-class-pattern': [bem, { message: 'Use BEM class names (block__element--modifier)' }],
    'custom-property-pattern': null,
    'custom-property-empty-line-before': null,
    'selector-disallowed-list': [/\.is-/],
    'color-named': 'never',
    'declaration-no-important': true,
  },
  overrides: [
    {
      files: ['assets/**/*.css'],
      rules: { 'color-no-hex': true },
    },
  ],
};
