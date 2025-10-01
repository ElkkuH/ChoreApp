// @ts-nocheck
import { Platform } from 'react-native';

let impl: any;
if (Platform.OS === 'web') {
  impl = require('./supabase.web');
} else {
  impl = require('./supabase.native');
}

export const supabase = impl.supabase;