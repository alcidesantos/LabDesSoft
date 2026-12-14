// client/src/commands/feed.js
// Liga-se ao SSE e imprime os eventos no stdout.
const { sseUrl } = require("../config");

async function run() {
  console.log(`A ligar a ${sseUrl} ...`);

  let res;
  try {
    res = await fetch(sseUrl, { headers: { Accept: "text/event-stream" } });
  } catch (e) {
    console.error(`SSE indisponível: ${e.message}`);
    process.exit(1);
  }

  if (!res.ok) {
    console.error(`SSE devolveu HTTP ${res.status}`);
    process.exit(1);
  }

  console.log("Ligado. Feed de alertas (Ctrl+C para sair):");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      console.log("SSE terminou.");
      break;
    }
    buffer += decoder.decode(value, { stream: true });

    // Processa mensagens completas (separadas por \n\n)
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const bloco = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);

      let evento = "message";
      let dados = "";
      for (const linha of bloco.split("\n")) {
        if (linha.startsWith("event: ")) evento = linha.slice(7);
        else if (linha.startsWith("data: ")) dados += linha.slice(6);
      }

      if (dados) {
        try {
          const parsed = JSON.parse(dados);
          console.log(`[${evento}] ${JSON.stringify(parsed)}`);
        } catch {
          console.log(`[${evento}] ${dados}`);
        }
      }
    }
  }
}

module.exports = { run };