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

  // URL polyfill
  if (!(global as any).URL) {
    (global as any).URL = require('url').URL;
  }

  // TextEncoder polyfill
  if (!(global as any).TextEncoder) {
    (global as any).TextEncoder = require('util').TextEncoder;
  }

  // TextDecoder polyfill
  if (!(global as any).TextDecoder) {
    (global as any).TextDecoder = require('util').TextDecoder;
  }
} 