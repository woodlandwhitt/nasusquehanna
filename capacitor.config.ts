import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.woodlandwhitt.nasusquehanna',
  appName: 'NA Susquehanna',
  webDir: 'dist',
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_river', iconColor: '#0B4F60' },
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover' },
  },
};

export default config;
