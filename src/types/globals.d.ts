declare var global: any;
declare var require: any;
declare var Buffer: any;

declare global {
  // Extend globalThis for web polyfills without adding heavy node types
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Global {
    Buffer?: any;
    process?: any;
    URL?: any;
    TextEncoder?: any;
    TextDecoder?: any;
  }
}

export {};
