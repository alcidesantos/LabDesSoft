// backend/src/app.js
const express = require("express");
const cors = require("cors");
const { authRouter } = require("./routes/auth.routes");
const { incidentsRouter } = require("./routes/incidents.routes");
const { resourcesRouter, incidentResourcesRouter } = require("./routes/resources.routes");
const { alertsRouter, subscriptionsRouter } = require("./routes/alerts.routes");
const { errorHandler, notFoundHandler } = require("./middleware/error");
const { authLimiter } = require("./middleware/rateLimit");

const { eventsRouter } = require("./routes/events.routes");
const { webhooksRouter } = require("./routes/webhooks.routes");

const { usersRouter } = require("./routes/users.routes");

const { montarDocs } = require("./docs/openapi");

const fs = require("fs");
const path = require("path");
const yaml = require("yaml");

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

app.get("/asyncapi.json", (_req, res) => {
  const spec = yaml.parse(
    fs.readFileSync(path.join(__dirname, "docs", "asyncapi.yaml"), "utf8"),
  );
  res.json(spec);
});

  app.use("/auth", authLimiter, authRouter);
  app.use("/incidents", incidentsRouter);
  app.use("/incidents", incidentResourcesRouter);
  app.use("/resources", resourcesRouter);
  app.use("/alerts", alertsRouter);
  app.use("/subscriptions", subscriptionsRouter);

  app.use("/events", eventsRouter);
  app.use("/webhooks", webhooksRouter);

  app.use("/users", usersRouter);

  montarDocs(app);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };