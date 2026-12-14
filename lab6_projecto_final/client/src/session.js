// client/src/session.js
// Guarda o token em ~/.catastrofes-cli.json (fora do repositório).
const fs = require("fs");
const path = require("path");
const os = require("os");

const SESSION_PATH = path.join(os.homedir(), ".catastrofes-cli.json");

function guardar(token, user) {
  fs.writeFileSync(SESSION_PATH, JSON.stringify({ token, user }, null, 2), "utf8");
}

function ler() {
  if (!fs.existsSync(SESSION_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(SESSION_PATH, "utf8"));
  } catch {
    return null;
  }
}

function apagar() {
  if (fs.existsSync(SESSION_PATH)) fs.unlinkSync(SESSION_PATH);
}

module.exports = { guardar, ler, apagar, SESSION_PATH };