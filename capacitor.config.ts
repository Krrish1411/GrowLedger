import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.khataghar.app',
  appName: 'GrowLedger',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#0a0f0c',
  android: {
    allowMixedContent: false,
    captureInput: true,
    backgroundColor: '#0a0f0c',
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_growledger',
      iconColor: '#0E4A2E',
    },
  },
};

export default config;
