const express = require('express');
const router = express.Router();

const controller = require('../controllers/utilizadores');
const validate = require('../middleware/validate');
const authMiddleware = require('../middleware/auth');
const roleMiddleware = require('../middleware/role');
const { utilizadorSchema, utilizadorUpdateSchema } = require('../validators/utilizador');

// Rota leve: qualquer autenticado (admin ou user)
router.get('/opcoes', authMiddleware, controller.opcoes);

// A partir daqui, tudo exige admin
router.use(authMiddleware, roleMiddleware('admin'));

router.get('/', controller.listar);
router.get('/:id', controller.obter);
router.get('/:id/tarefas', controller.tarefasDoUtilizador);
router.post('/', validate(utilizadorSchema), controller.criar);
router.put('/:id', validate(utilizadorUpdateSchema), controller.atualizar);
router.delete('/:id', controller.eliminar);

module.exports = router;