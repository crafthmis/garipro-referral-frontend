import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

// This is the first time ESLint has run on this codebase, so Next's bundled
// preset (React Compiler hook rules, no-img-element, etc.) surfaces ~90
// pre-existing findings unrelated to the de-dup work this wave is enforcing.
// Downgrade its rules to warnings so `next lint` stays informative without
// newly failing CI for issues out of scope here; fixing them is separate,
// deliberate follow-up work.
const nextCoreWebVitalsAsWarnings = nextCoreWebVitals.map((config) => {
  if (!config.rules) return config;
  const rules = Object.fromEntries(
    Object.entries(config.rules).map(([rule, severity]) => {
      const isErrorArray = Array.isArray(severity) && (severity[0] === 'error' || severity[0] === 2);
      const isErrorLevel = severity === 'error' || severity === 2;
      if (isErrorArray) return [rule, ['warn', ...severity.slice(1)]];
      if (isErrorLevel) return [rule, 'warn'];
      return [rule, severity];
    })
  );
  return { ...config, rules };
});

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  ...nextCoreWebVitalsAsWarnings,
  {
    // A single block: ESLint flat config replaces (doesn't merge) a rule's
    // options between config objects that apply to the same file, so all
    // no-restricted-syntax selectors must live together here.
    //
    // Raw <button>/<table> are the primitives' own job to render — everything
    // outside common/ and TestUI/sharedUI/ must go through them instead.
    // The base-URL selector doesn't apply inside http.ts/importService.ts,
    // which are the one documented place a base-URL constant is legitimate.
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/components/common/**',
      'src/components/TestUI/sharedUI/**',
      'src/api/http.ts',
      'src/api/importService.ts',
    ],
    rules: {
      // 'warn', not 'error': turning this on surfaced 112 pre-existing raw
      // <button>/<table> instances Wave 4's Button/DataTable migration didn't
      // cover. Fixing those is a separate, deliberate cleanup — this rule's
      // job right now is to stop new bypasses without newly failing CI.
      'no-restricted-syntax': [
        'warn',
        {
          selector: "JSXOpeningElement[name.name='button']",
          message: 'Use common/Form/Button instead of a raw <button> element.',
        },
        {
          selector: "JSXOpeningElement[name.name='table']",
          message: 'Use common/DataTable instead of a raw <table> element.',
        },
        {
          selector:
            "MemberExpression[object.object.name='process'][object.property.name='env'][property.name='NEXT_PUBLIC_API_URL']",
          message:
            "Don't read NEXT_PUBLIC_API_URL to build a new API base-URL constant — route requests through api/http.ts's apiRequest instead of duplicating the base URL.",
        },
      ],
    },
  },
];

export default eslintConfig;
