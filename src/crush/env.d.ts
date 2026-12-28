/// <reference types="vite/client" />

declare module 'occt-import-js' {
  const init: (options: object) => Promise<unknown>;
  export default init;
}
