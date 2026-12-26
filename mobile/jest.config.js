module.exports = {
  preset: '@react-native/jest-preset',
  watchman: false,
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/__tests__/fixtures/'],
  moduleNameMapper: {
    '\\.(wav|mp3|m4a|ttf|otf)$': '<rootDir>/__mocks__/fileMock.js',
  },
};
