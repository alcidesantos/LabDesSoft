const express = require('express');
const router = express.Router();

const controller = require('../controllers/tarefas');
const validate = require('../middleware/validate');
const { tarefaSchema } = require('../validators/tarefa');

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.post('/', validate(tarefaSchema), controller.criar);
router.put('/:id', validate(tarefaSchema), controller.atualizar);
router.delete('/:id', controller.eliminar);

module.exports = router;