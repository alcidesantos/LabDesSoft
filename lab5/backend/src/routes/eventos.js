const express = require('express');
const router = express.Router();
const sse = require('../sse');

router.get('/', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  res.flushHeaders();

  res.write(`event: ligado\ndata: ${JSON.stringify({ ts: new Date().toISOString() })}\n\n`);

  sse.adicionarCliente(res);

  const ping = setInterval(() => res.write(': ping\n\n'), 25000);

  req.on('close', () => clearInterval(ping));
});

module.exports = router;