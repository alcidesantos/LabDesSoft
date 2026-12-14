// backend/src/docs/openapi.js
const fs = require("fs");
const path = require("path");
const yaml = require("yaml");
const swaggerUi = require("swagger-ui-express");

function montarDocs(app) {
  const ficheiro = path.join(__dirname, "openapi.yaml");
  const spec = yaml.parse(fs.readFileSync(ficheiro, "utf8"));
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
  // JSON cru, para clientes que queiram consumir o contrato
  app.get("/api-docs.json", (_req, res) => res.json(spec));
}

module.exports = { montarDocs };