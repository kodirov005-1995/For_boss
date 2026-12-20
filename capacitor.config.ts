import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'uz.temirdaftar.app',
  appName: 'TemirDaftar',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
