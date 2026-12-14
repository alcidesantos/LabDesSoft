// client/src/config.js
require("dotenv/config");

module.exports = {
  apiUrl: process.env.API_URL || "http://localhost:3005",
  wsUrl: process.env.WS_URL || "ws://localhost:3005/ws",
  sseUrl: process.env.SSE_URL || "http://localhost:3005/events/alerts",
};