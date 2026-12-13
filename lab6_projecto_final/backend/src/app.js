// backend/src/app.js
const express = require("express");
const cors = require("cors");
const { authRouter } = require("./routes/auth.routes");
const { incidentsRouter } = require("./routes/incidents.routes");
const { errorHandler, notFoundHandler } = require("./middleware/error");

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "catastrofes-api",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/auth", authRouter);
  app.use("/incidents", incidentsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };