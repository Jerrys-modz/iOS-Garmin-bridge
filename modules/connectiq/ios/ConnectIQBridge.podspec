Pod::Spec.new do |s|
  s.name           = 'ConnectIQBridge'
  s.version        = '0.1.0'
  s.summary        = 'Expo module around Garmin Connect IQ iOS SDK'
  s.description    = 'Two-way messages between the app and a Connect IQ watch app.'
  s.author         = ''
  s.homepage       = 'https://github.com/Jerrys-modz/iOS-Garmin-bridge'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Garmin's SDK is not committed; `npm run fetch:ciq` puts it here.
  s.vendored_frameworks = 'Frameworks/ConnectIQ.xcframework'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '*.{h,m,mm,swift}'
end
