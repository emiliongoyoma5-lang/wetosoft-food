/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LICENSING_API_BASE_URL: string;
  readonly VITE_LICENSING_ISSUER?: string;
  readonly VITE_LICENSING_AUDIENCE?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
