const fs = require("node:fs");
const express = require("express");
const cookieSession = require("cookie-session");
const config = require("./config");
const healthRouter = require("./routes/health");
const jobsRouter = require("./routes/jobs");
const adminRouter = require("./routes/admin");

fs.mkdirSync(config.workDir, { recursive: true });

const app = express();
app.set("trust proxy", 1);

const corsOrigins = String(config.corsOrigin || "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

if (corsOrigins.length) {
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && corsOrigins.includes(origin)) {
      res.header("Access-Control-Allow-Origin", origin);
      res.header("Vary", "Origin");
      res.header("Access-Control-Allow-Headers", "Content-Type, X-API-Key, Authorization");
      res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    }
    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    return next();
  });
}

app.use(
  cookieSession({
    name: "gpbackend_admin",
    secret: config.sessionSecret,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 12 * 60 * 60 * 1000
  })
);

app.use(express.static(config.staticDir));

app.use(healthRouter);
app.use("/api/v1", jobsRouter);
app.use(adminRouter);

app.use((err, _req, res, _next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Arquivo muito grande." });
  }
  return res.status(500).json({ error: err.message || "Erro interno." });
});

app.listen(config.port, () => {
  process.stdout.write(`prova-api em http://localhost:${config.port}\n`);
});
