module.exports = {
  preset: "@react-native/jest-preset",
  // React Navigation ships untranspiled ESM, so Babel has to process it too.
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation)/|react-native-)",
  ],
};
