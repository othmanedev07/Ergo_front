type Env = Record<string, string | undefined>;
const env = import.meta.env as unknown as Env;

export const backendUrl =
  env.VITE_BACKEND_URL || env.BACKEND_URL || "http://127.0.0.1:8000";
