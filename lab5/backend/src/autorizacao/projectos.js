// Regras de autorização para Projectos.
// - leitura: qualquer autenticado (admin ou user)
// - escrita (criar/editar/eliminar): só admin

function podeGerirProjectos(user) {
  return user?.role === 'admin';
}

module.exports = { podeGerirProjectos };