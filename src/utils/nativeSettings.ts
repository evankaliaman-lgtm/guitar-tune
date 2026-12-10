import { Capacitor, registerPlugin } from '@capacitor/core';

interface AppSettingsPlugin {
  openAppSettings(): Promise<void>;
}

const AppSettings = registerPlugin<AppSettingsPlugin>('AppSettings');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function openAndroidAppSettings(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    await AppSettings.openAppSettings();
    return true;
  } catch {
    return false;
  }
}
