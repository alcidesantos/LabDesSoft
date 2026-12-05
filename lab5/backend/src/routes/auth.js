const express = require('express');
const router = express.Router();

const controller = require('../controllers/auth');
const validate = require('../middleware/validate');
const authMiddleware = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');
const { loginSchema } = require('../validators/auth');

router.post('/login', loginLimiter, validate(loginSchema), controller.login);
router.get('/me', authMiddleware, controller.me);

module.exports = router;