export const projects = [
  {
    id: 'doodledeck', name: 'DoodleDeck', category: 'web', platform: 'BROWSER',
    url: 'https://doodledeck.pages.dev', preview: 'doodle',
    description: 'A little space for your big ideas. A private, browser-local drawing studio.',
    detail: 'An Excalidraw-powered drawing studio with a Mac-inspired interface. Sketch, map ideas and explore a clean canvas without sending your drawings to a server.',
    features: ['Excalidraw-powered canvas', 'Browser-local drawings', 'Runs directly in your browser'],
    action: 'Open app'
  },
  {
    id: 'formfit', name: 'FormFit', category: 'web', platform: 'BROWSER',
    url: 'https://formfit-photo.pages.dev', preview: 'formfit',
    description: 'The right photo, without the fuss. Crop, resize and compress for online forms.',
    detail: 'A private photo preparation tool for online forms. Adjust dimensions, crop your photo and reduce file size directly in your browser.',
    features: ['Crop and resize photos', 'Compress for upload requirements', 'Browser-only image processing'],
    action: 'Open app'
  },
  {
    id: 'simpleview', name: 'simpleView', category: 'android', platform: 'ANDROID 14+',
    url: 'https://github.com/oraclesoul/simpleView/releases/download/v1.0/simpleView-1.0.apk', preview: 'simpleview',
    description: 'Just you and your document. A tiny, distraction-free PDF viewer for Android.',
    detail: 'A small, dependency-free PDF viewer using Android’s built-in PDF renderer. Open documents from your device, zoom in, navigate pages and read without unnecessary distractions.',
    features: ['Continuous scrolling and pinch-to-zoom', 'Page navigation and dark pages mode', 'No network access or unnecessary permissions'],
    action: 'Download APK',
    note: 'For Android 14 and newer. This is a direct APK download, not a browser app. Install only if you trust the source; Android may ask you to allow installation from your browser.'
  },
  {
    id: 'scanly', name: 'Scanly', category: 'android', platform: 'ANDROID',
    url: 'https://github.com/oraclesoul/scanly-android/releases/download/v1.1/Scanly.apk', preview: 'scanly',
    description: 'From paper to PDF. An ad-free scanner for the documents that matter.',
    detail: 'An Android document scanner designed to turn paper into useful digital files. Capture pages, adjust the crop, apply document filters and export an ordered PDF.',
    features: ['Document cropping and enhanced filters', 'Reorder scanned pages', 'PDF export without ads'],
    action: 'Download APK',
    note: 'This is a direct Android APK download. Install only if you trust the source; Android may ask you to allow installation from your browser.'
  },
  {
    id: 'airwise', name: 'Airwise', category: 'android', platform: 'ANDROID / FITBIT AIR',
    url: 'https://github.com/oraclesoul/airwise-fitbit-air/releases/download/v1.0.0/Airwise-v1.0.0.apk', preview: 'airwise',
    description: 'Your health, a little clearer. Sleep, workouts and vitals for Fitbit Air.',
    detail: 'A Google-style Android companion for Fitbit Air. Explore sleep, workouts, vitals and insights through Health Connect in one focused interface.',
    features: ['Sleep and workout overview', 'Vitals and health insights', 'Health Connect integration'],
    action: 'Download APK',
    note: 'Requires an Android device and compatible Health Connect data for Fitbit Air. This is a direct APK download, not a browser app. Install only if you trust the source.'
  }
];

export function filterProjects(category) {
  return projects.filter(project => category === 'all' || project.category === category);
}

export function createEmailDraft({ name, email, service, message }) {
  const subject = `Project enquiry: ${service}`;
  const body = `Hi Neha AI Solution,\n\n${message.trim()}\n\nInterested in: ${service}\nName: ${name.trim()}\nReply to: ${email.trim()}\n\nLet's explore what's possible.`;
  return { body, url: `mailto:neha@nehaaisolution.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}
