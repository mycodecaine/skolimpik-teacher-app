import { type CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'my.codecaine.sportsday.teacher',
  appName: 'SportsDay Teacher',
  webDir: 'dist/sportsday-teacher-app/browser',
  android: {
    // Release builds must never allow cleartext HTTP (docs/guides/releasing.md).
    allowMixedContent: false,
  },
};

export default config;
