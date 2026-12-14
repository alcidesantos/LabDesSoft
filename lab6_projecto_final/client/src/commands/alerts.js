// client/src/commands/alerts.js
const { pedido } = require("../http");

async function run() {
  const data = await pedido("GET", "/alerts");
  if (!data.alerts || data.alerts.length === 0) {
    console.log("Sem alertas ativos.");
    return;
  }
  console.log(`Alertas ativos (${data.alerts.length}):`);
  for (const a of data.alerts) {
    console.log(`  [${a.level}] ${a.title} — ${a.region} (${a.startsAt} → ${a.endsAt})`);
    console.log(`    ${a.message}`);
  }
}

module.exports = { run };