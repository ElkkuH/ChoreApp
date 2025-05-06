import { Platform } from 'react-native';

// Polyfill for web platform
if (Platform.OS === 'web') {
  // @ts-ignore
  if (!global.Buffer) {
    // @ts-ignore
    global.Buffer = require('buffer').Buffer;
  }
  
  // @ts-ignore
  if (!global.process) {
    // @ts-ignore
    global.process = require('process');
  }
  
  // Required for Supabase
  // @ts-ignore
  if (!global.atob) {
    // @ts-ignore
    global.atob = b64 => Buffer.from(b64, 'base64').toString('binary');
  }
  
  // @ts-ignore
  if (!global.btoa) {
    // @ts-ignore
    global.btoa = str => Buffer.from(str, 'binary').toString('base64');
  }
} 