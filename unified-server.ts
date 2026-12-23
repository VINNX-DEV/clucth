/**
 * Servidor unificado — Next.js + API Express + WebSocket de voz num processo só.
 * Usado em produção (Discloud): escuta em 0.0.0.0:$PORT (Discloud exige 8080).
 *
 * Rotas:
 *   /api/*  -> API Express (server/index.ts)
 *   /ws     -> sinalização WebRTC (attachApi)
 *   resto   -> Next.js
 */
import { createServer } from "node:http";
import next from "next";
import { app as apiApp, attachApi } from "./server/index.ts";

// produção por padrão; dev local usa `npm run dev` (next dev) + API separada
const dev = process.env.NODE_ENV === "development";
const port = Number(process.env.PORT ?? 8080);
const hostname = "0.0.0.0";

const nextApp = next({ dev, port, hostname });
const handle = nextApp.getRequestHandler();

nextApp.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const url = req.url ?? "";
    if (url === "/api" || url.startsWith("/api/")) {
      apiApp(req, res);
      return;
    }
    void handle(req, res);
  });
  attachApi(httpServer);
  httpServer.listen(port, hostname, () => {
    console.log(`[clutch] http://${hostname}:${port} (${dev ? "dev" : "production"})`);
  });
});
