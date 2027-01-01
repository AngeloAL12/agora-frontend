const { withPodfile } = require('expo/config-plugins');

const MIN_TARGET = '15.1';
const ANCHOR = 'post_install do |installer|';

// Xcode 27 refuses to build pods whose deployment target is below iOS 15.
const SNIPPET = `
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        current = config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.new(current) < Gem::Version.new('${MIN_TARGET}')
          config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_TARGET}'
        end
      end
    end`;

function addMinTarget(podfile) {
  if (podfile.includes(SNIPPET)) return podfile;
  if (!podfile.includes(ANCHOR)) {
    throw new Error('withMinPodDeploymentTarget: post_install not found');
  }
  return podfile.replace(ANCHOR, `${ANCHOR}${SNIPPET}`);
}

module.exports = (config) =>
  withPodfile(config, (mod) => {
    mod.modResults.contents = addMinTarget(mod.modResults.contents);
    return mod;
  });

module.exports.addMinTarget = addMinTarget;
