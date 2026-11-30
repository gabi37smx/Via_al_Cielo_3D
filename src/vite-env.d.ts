/// <reference types="vite/client" />

/** La versión del juego (la de package.json, la pone vite.config.ts). */
declare const __VERSION__: string;

interface ImportMetaEnv {
  /** URL del proyecto de Supabase (https://xxxx.supabase.co). */
  readonly VITE_SUPABASE_URL?: string;
  /** Clave publishable (pública) de Supabase. NUNCA la secreta. */
  readonly VITE_SUPABASE_CLAVE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
