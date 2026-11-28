/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The KENNIX API, e.g. https://3-106-109-132.sslip.io/api/v1 (default http://localhost:8000/api/v1). */
  readonly VITE_API_URL?: string
  /** `false` hides the preview super admin login on the sign-in page. */
  readonly VITE_PREVIEW_LOGINS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
