// Regras de autorização para Tarefas.
// - admin: pode tudo
// - user: só pode operar sobre as suas tarefas (id_utilizador === req.user.id)

function ehAdmin(user) {
  return user?.role === 'admin';
}

// Pode ver a tarefa?
function podeVerTarefa(user, tarefa) {
  if (ehAdmin(user)) return true;
  return tarefa.id_utilizador === user.id;
}

// Pode editar a tarefa?
function podeEditarTarefa(user, tarefa) {
  if (ehAdmin(user)) return true;
  return tarefa.id_utilizador === user.id;
}

// Pode eliminar a tarefa?
function podeEliminarTarefa(user, tarefa) {
  if (ehAdmin(user)) return true;
  return tarefa.id_utilizador === user.id;
}

// Forçar o dono no body, consoante o papel.
// - admin: respeita o que vier no body (ou null)
// - user: força id_utilizador = user.id (ignora o body)
function forcarDonoNoBody(user, body) {
  if (ehAdmin(user)) {
    return { ...body };
  }
  return { ...body, id_utilizador: user.id };
}

// No PUT, um user não pode mudar o id_utilizador
function forcarDonoNoUpdate(user, body) {
  if (ehAdmin(user)) {
    return { ...body };
  }
  // remove o campo para não ser atualizado
  const { id_utilizador, ...resto } = body;
  return resto;
}

module.exports = {
  ehAdmin,
  podeVerTarefa,
  podeEditarTarefa,
  podeEliminarTarefa,
  forcarDonoNoBody,
  forcarDonoNoUpdate,
};