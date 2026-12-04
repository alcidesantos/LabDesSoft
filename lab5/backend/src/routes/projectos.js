const express = require('express');
const router = express.Router();

const controller = require('../controllers/projectos');
const validate = require('../middleware/validate');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');
const { projectoSchema } = require('../validators/projecto');

router.use(authMiddleware);

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.get('/:id/tarefas', controller.tarefasDoProjecto);

// Mutações: só admin
router.post('/', roleMiddleware('admin'), validate(projectoSchema), controller.criar);
router.put('/:id', roleMiddleware('admin'), validate(projectoSchema), controller.atualizar);
router.delete('/:id', roleMiddleware('admin'), controller.eliminar);

module.exports = router;