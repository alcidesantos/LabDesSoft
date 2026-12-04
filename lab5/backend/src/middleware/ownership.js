// Helper para respostas 404 uniformes (recurso inexistente OU não pertence ao utilizador).
// Decisão: ocultar a existência de recursos alheios (404 em vez de 403).
function naoEncontrado(res, mensagem = 'Recurso não encontrado') {
  return res.status(404).json({
    error: mensagem,
    code: 'NAO_ENCONTRADO',
  });
}

module.exports = { naoEncontrado };