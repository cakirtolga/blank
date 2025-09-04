// plugins/with-ads-downgrade.js
const { withAppBuildGradle } = require('@expo/config-plugins');

module.exports = function withAdsDowngrade(config) {
  return withAppBuildGradle(config, (c) => {
    const forceBlock = `
configurations.all {
    resolutionStrategy {
        force "com.google.android.gms:play-services-ads:23.5.0"
        force "org.jetbrains.kotlin:kotlin-stdlib:1.9.24"
        force "org.jetbrains.kotlin:kotlin-stdlib-jdk7:1.9.24"
        force "org.jetbrains.kotlin:kotlin-stdlib-jdk8:1.9.24"
        force "org.jetbrains.kotlin:kotlin-reflect:1.9.24"
    }
}
`;
    if (!c.modResults.contents.includes('play-services-ads:23.5.0')) {
      c.modResults.contents = c.modResults.contents.replace(
        'dependencies {',
        `${forceBlock}\n\ndependencies {`
      );
    }
    return c;
  });
};