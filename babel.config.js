module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      '@babel/plugin-transform-export-namespace-from',
      'react-native-paper/babel',
      '@babel/plugin-transform-runtime',
    ],
    env: {
      production: {
        plugins: ['transform-remove-console']
      },
      web: {
        presets: ['@babel/preset-env']
      }
    }
  };
}; 