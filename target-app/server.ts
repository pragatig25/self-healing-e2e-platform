import express from "express";
import path from "path";

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);
const APP_VERSION = process.env.APP_VERSION || "v1";

const serveDir = path.resolve(__dirname, APP_VERSION);

app.use(express.static(serveDir));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", version: APP_VERSION, timestamp: new Date().toISOString() });
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(serveDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`[target-app] Serving ${APP_VERSION} on http://localhost:${PORT}`);
});
