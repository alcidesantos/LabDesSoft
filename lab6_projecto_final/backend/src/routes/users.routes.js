// backend/src/routes/users.routes.js
const { Router } = require("express");
const { authenticate } = require("../middleware/auth");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../lib/asyncHandler");
const { prisma } = require("../orm/prisma");

const usersRouter = Router();
usersRouter.use(authenticate);

// Listar utilizadores (apenas COORDINATOR/ADMIN). Filtro opcional por role.
usersRouter.get(
  "/",
  authorize("COORDINATOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.role) where.role = req.query.role;
    const users = await prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, region: true },
      orderBy: { name: "asc" },
    });
    res.json({ users });
  }),
);

module.exports = { usersRouter };