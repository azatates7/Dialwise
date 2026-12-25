import { ToastAndroid } from 'react-native';

/** Ekranın altında kısa süre görünen yazı. */
export const Toast: { SHORT: number; LONG: number; show: (text: string, duration: number) => void } = ToastAndroid;
