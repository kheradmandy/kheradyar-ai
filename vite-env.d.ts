/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_BUILD_VERSION__: string;
declare const __APP_BUILD_TIME__: string;

interface Window {
  __KHERADYAR_ACTIVE_GENERATION__?: boolean;
}
