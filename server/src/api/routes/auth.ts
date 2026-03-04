import { Router, type Request, type Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";

export const authRouter = Router();

authRouter.post("/login", (req: Request, res: Response) => {
  const { password } = req.body;

  if (!password) {
    res.status(400).json({ error: "Password is required" });
    return;
  }

  if (password !== config.auth.adminPassword) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }

  const token = jwt.sign({ role: "admin" }, config.auth.jwtSecret, { expiresIn: "7d" });
  res.json({ token });
});

authRouter.get("/verify", (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "No token provided" });
    return;
  }

  try {
    const decoded = jwt.verify(authHeader.slice(7), config.auth.jwtSecret);
    res.json({ valid: true, decoded });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});
