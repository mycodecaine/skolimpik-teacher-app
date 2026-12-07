// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/**
 * Architecture boundaries from AGENTS.md ("Structure & dependency rules"), enforced with the
 * built-in `no-restricted-imports` rule. Cross-layer imports must use the path aliases
 * (`@core/*`, `@shared/*`), so relative imports that climb out of a feature are banned.
 *
 * ESLint replaces (does not merge) a rule's options when several blocks match the same
 * file, so every block lists all patterns that apply to its files.
 */
/** @typedef {{ regex: string, message: string }} Pattern */

/**
 * @param {...Pattern} patterns
 * @returns {import('eslint').Linter.RuleEntry}
 */
const restrict = (...patterns) => ['error', { patterns }];

const rule = {
  noFeatureAlias: {
    regex: '^@features/',
    message: 'Features must not import other features. Move shared code to @shared or @core.',
  },
  noCoreOrFeaturesFromShared: {
    regex: '^(@core|@features)/|^\\.{1,2}/(.*/)?(core|features)/',
    message: 'shared/ is presentational and must not import from core/ or features/.',
  },
  /** @param {number} depth @returns {Pattern} */
  noRelativeOutOf: (depth) => ({
    regex: `^(\\.\\./){${depth}}`,
    message: 'Do not climb out of the feature folder. Use @core/* or @shared/* imports.',
  }),
  noGeneratedApiInUi: {
    regex: '^@core/api(/|$)',
    message: 'Only features/*/data and core services may use the generated API client.',
  },
  noHttpClientInUi: {
    regex: '^@angular/common/http$',
    message: 'Components never call HttpClient directly; go through a data/ store.',
  },
  noCapacitorOutsideNative: {
    regex: '^(@capacitor(-community)?/|capacitor-)',
    message: 'Capacitor plugins are only used through the core/native/* wrappers.',
  },
  noTestingInApp: {
    regex: '^@testing/',
    message: 'src/testing/ is for specs only.',
  },
};

/** @param {Pattern[]} [extra] @returns {Pattern[]} */
const featureRules = (extra = []) => [
  rule.noFeatureAlias,
  rule.noTestingInApp,
  rule.noCapacitorOutsideNative,
  ...extra,
];

module.exports = defineConfig([
  {
    ignores: [
      'src/app/core/api/**',
      'dist/**',
      '.angular/**',
      'coverage/**',
      'android/**',
      'ios/**',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'sd',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'sd',
          style: 'kebab-case',
        },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },

  // ---- Architecture boundaries -------------------------------------------------------
  {
    files: ['src/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict(rule.noCapacitorOutsideNative, rule.noTestingInApp),
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict(
        {
          regex: '^(@features/|\\.{1,2}/(.*/)?features/)',
          message: 'core/ must not import features/.',
        },
        rule.noTestingInApp,
        rule.noCapacitorOutsideNative,
      ),
    },
  },
  // The only place Capacitor plugins may be imported.
  {
    files: ['src/app/core/native/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict(
        {
          regex: '^(@features/|\\.{1,2}/(.*/)?features/)',
          message: 'core/ must not import features/.',
        },
        rule.noTestingInApp,
      ),
    },
  },
  {
    files: ['src/app/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict(
        rule.noCoreOrFeaturesFromShared,
        rule.noTestingInApp,
        rule.noCapacitorOutsideNative,
      ),
    },
  },
  // features/<area>/<file>.ts (routes)
  {
    files: ['src/app/features/*/*.ts'],
    rules: { 'no-restricted-imports': restrict(...featureRules([rule.noRelativeOutOf(1)])) },
  },
  // features/<area>/data/*.ts
  {
    files: ['src/app/features/*/data/**/*.ts'],
    rules: { 'no-restricted-imports': restrict(...featureRules([rule.noRelativeOutOf(2)])) },
  },
  // features/<area>/{pages,components}/*.ts: no generated client, no HttpClient
  {
    files: ['src/app/features/*/pages/**/*.ts', 'src/app/features/*/components/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict(
        ...featureRules([rule.noRelativeOutOf(2), rule.noGeneratedApiInUi, rule.noHttpClientInUi]),
      ),
    },
  },
  // Specs may use test helpers (but still never real plugins; fake the core/native wrapper)
  {
    files: ['**/*.spec.ts', 'src/testing/**/*.ts'],
    rules: { 'no-restricted-imports': restrict(rule.noCapacitorOutsideNative) },
  },

  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
]);
