// The app on fake data: Firebase stubbed, the API answered from fixtures.ts
// after a delay set by GET /__delay?ms=N, so skeletons show, then content;
// GET /__role?role=ADMIN|USER sets the role /me answers.
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { answer } from "./fixtures";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
let delayMs = 0;
let role = "USER";

const mockApi: Plugin = {
  name: "mock-api",
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const url = new URL(request.url ?? "/", "http://localhost");
      const send = (type: string, body: string) => {
        response.setHeader("content-type", type);
        response.end(body);
      };
      if (url.pathname === "/__role") {
        role = url.searchParams.get("role") ?? "USER";
        return send("text/plain", "ok");
      }
      if (url.pathname === "/__delay") {
        delayMs = Number(url.searchParams.get("ms") ?? 0);
        return send("text/plain", "ok");
      }
      if (url.pathname === "/config.js") {
        const firebase = Object.fromEntries(
          [
            "apiKey",
            "authDomain",
            "projectId",
            "appId",
            "messagingSenderId",
            "storageBucket",
          ].map((key) => [key, "stub"]),
        );
        return send(
          "text/javascript",
          `window.__APP_CONFIG__ = ${JSON.stringify({ backendUrl: "/api", websocketUrl: "ws://127.0.0.1:9", firebase })};`,
        );
      }
      if (!url.pathname.startsWith("/api/v1/")) {
        return next();
      }
      const body = answer(
        url.pathname.slice("/api/v1".length),
        url.searchParams,
        role,
      );
      setTimeout(() => {
        response.statusCode = body === null ? 404 : 200;
        send(
          "application/json",
          JSON.stringify(
            body ?? { code: "UNKNOWN_ERROR", message: "not mocked" },
          ),
        );
      }, delayMs);
    });
  },
};

export default defineConfig({
  root: here(".."),
  plugins: [react(), mockApi],
  resolve: {
    alias: {
      "firebase/app": here("./stubs/firebase-app.ts"),
      "firebase/auth": here("./stubs/firebase-auth.ts"),
    },
  },
  server: { port: 5798, strictPort: true },
});
