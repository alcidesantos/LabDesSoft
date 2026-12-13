// backend/src/app.js
const express = require("express");
const cors = require("cors");
const { authRouter } = require("./routes/auth.routes");
const { incidentsRouter } = require("./routes/incidents.routes");
const { resourcesRouter, incidentResourcesRouter } = require("./routes/resources.routes");
const { errorHandler, notFoundHandler } = require("./middleware/error");
const { authLimiter } = require("./middleware/rateLimit");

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

  app.use("/auth", authLimiter, authRouter);
  app.use("/incidents", incidentsRouter);
  app.use("/incidents", incidentResourcesRouter);
  app.use("/resources", resourcesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };