const express = require('express');
const router = express.Router();

const controller = require('../controllers/utilizadores');
const validate = require('../middleware/validate');
const { utilizadorSchema } = require('../validators/utilizador');

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.get('/:id/tarefas', controller.tarefasDoUtilizador);
router.post('/', validate(utilizadorSchema), controller.criar);
router.put('/:id', validate(utilizadorSchema), controller.atualizar);
router.delete('/:id', controller.eliminar);

module.exports = router;