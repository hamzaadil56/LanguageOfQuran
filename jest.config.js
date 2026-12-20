module.exports = {
  preset: '@react-native/jest-preset',
  watchman: false,
  moduleNameMapper: {
    '\\.(wav|mp3|m4a|ttf|otf)$': '<rootDir>/__mocks__/fileMock.js',
  },
};
