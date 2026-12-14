export {};

declare global {
  interface Env {
    DB: D1Database;
    APP_ENV: "staging" | "production";
  }
}
