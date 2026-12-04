const express = require('express');
const router = express.Router();

const controller = require('../controllers/projectos');
const validate = require('../middleware/validate');
const { projectoSchema } = require('../validators/projecto');

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.get('/:id/tarefas', controller.tarefasDoProjecto);
router.post('/', validate(projectoSchema), controller.criar);
router.put('/:id', validate(projectoSchema), controller.atualizar);
router.delete('/:id', controller.eliminar);

module.exports = router;