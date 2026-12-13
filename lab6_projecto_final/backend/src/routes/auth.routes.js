// backend/src/routes/auth.routes.js
const { Router } = require("express");
const {
  registerSchema,
  loginSchema,
  register,
  login,
  me,
} = require("../services/auth.service");
const { authenticate } = require("../middleware/auth");

const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await register(input);
    res.status(201).json(result);
  } catch (e) {
    next(e);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await login(input);
    res.json(result);
  } catch (e) {
    next(e);
  }
});

authRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await me(req.user.id);
    res.json({ user });
  } catch (e) {
    next(e);
  }
});

module.exports = { authRouter };