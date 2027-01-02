/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Production builds show the coming-soon page unless this is exactly "false" (launch). */
  readonly VITE_COMING_SOON?: string;
}
