import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.blockmasterpuzzle',
  appName: 'Block Master',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#0C0518",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    }
  }
};

export default config;
