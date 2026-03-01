import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = createServer(app);

  // WebSocket Server
  const wss = new WebSocketServer({ server: httpServer });

  // Global State
  let globalState = {
    count: 0,
    density: 'Low',
    riskScore: 0,
    lastUpdate: Date.now()
  };

  wss.on("connection", (ws: WebSocket) => {
    console.log("Client connected");

    // Send current state to new client
    ws.send(JSON.stringify({ type: "INIT", state: globalState }));

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === "UPDATE_STATE") {
          // Update global state
          globalState = {
            ...message.state,
            lastUpdate: Date.now()
          };

          // Broadcast to all other clients
          wss.clients.forEach((client) => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify({ type: "STATE_CHANGED", state: globalState }));
            }
          });
        }
      } catch (err) {
        console.error("WS Message Error:", err);
      }
    });

    ws.on("close", () => console.log("Client disconnected"));
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", clients: wss.clients.size });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    app.use(express.static("dist"));
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
