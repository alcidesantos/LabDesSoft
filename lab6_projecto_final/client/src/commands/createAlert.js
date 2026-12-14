// client/src/commands/createAlert.js
const { pedido } = require("../http");

async function run(jsonArg) {
  if (!jsonArg) {
    console.error(
      'Uso: catastrofes create-alert \'{"title":"...","message":"...","level":"WARNING","region":"...","startsAt":"ISO","endsAt":"ISO"}\'',
    );
    process.exit(1);
  }

  let payload;
  try {
    payload = JSON.parse(jsonArg);
  } catch {
    console.error("JSON inválido. Verifica o argumento.");
    process.exit(1);
  }

  const data = await pedido("POST", "/alerts", payload);
  console.log(`Alerta criado: ${data.alert.id}`);
  console.log(`  ${data.alert.title} — ${data.alert.level} (${data.alert.region})`);
}

module.exports = { run };