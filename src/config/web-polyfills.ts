import { Platform } from 'react-native';

// Polyfill for web platform
if (Platform.OS === 'web') {
  // Buffer polyfill
  if (!(global as any).Buffer) {
    (global as any).Buffer = require('buffer').Buffer;
  }

  // Process polyfill
  if (!(global as any).process) {
    (global as any).process = require('process/browser');
  }

  // Base64 polyfills
  if (!(global as any).atob) {
    (global as any).atob = (b64: string) => Buffer.from(b64, 'base64').toString('binary');
  }

  if (!(global as any).btoa) {
    (global as any).btoa = (str: string) => Buffer.from(str, 'binary').toString('base64');
  }

  // Avoid heavy Node URL and util polyfills unless missing
  if (!(global as any).URL && typeof URL !== 'undefined') {
    (global as any).URL = URL;
  }
  if (!(global as any).TextEncoder && typeof TextEncoder !== 'undefined') {
    (global as any).TextEncoder = TextEncoder as any;
  }
  if (!(global as any).TextDecoder && typeof TextDecoder !== 'undefined') {
    (global as any).TextDecoder = TextDecoder as any;
  }
} 