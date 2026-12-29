const rawPlugin = require('@firebase/eslint-plugin-security-rules');
const firebaseRulesPlugin = rawPlugin.default || rawPlugin;
const rec = firebaseRulesPlugin.configs['flat/recommended'];

module.exports = [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'js/**/*', 'server.js', 'eslint.config.js'],
  },
  ...(Array.isArray(rec) ? rec : [rec]),
];
