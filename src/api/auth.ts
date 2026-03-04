import express, { Request, Response } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { hashPass } from "../utils/hashPass";
import prisma from "../db";

interface RegisterBody {
  username?: string;
  email?: string;
  password?: string;
}

const router = express.Router();

interface LoginBody {
  email?: string;
  password?: string;
}

// secret for JWT; in a real app this should come from an env var
const JWT_SECRET = process.env.JWT_SECRET || "secret";

router.post(
  "/login",
  async function (
    req: Request<{}, {}, LoginBody>,
    res: Response,
  ) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: "1h" },
      );

      return res.status(200).json({
        token,
        user: { id: user.id, username: user.username, email: user.email },
      });
    } catch (e) {
      return res.status(500).json({ error: e });
    }
  },
);

router.post(
  "/logout",
  async function (req: Request, res: Response) {
    // logout is handled on the client by discarding the token.
    // we simply respond with success so the client can act accordingly.
    return res.status(200).json({ message: "Logged out" });
  },
);

router.post(
  "/register",
  async function (req: Request<{}, {}, RegisterBody>, res: Response) {
    try {
      const { username, email, password } = req.body;
      if (!email || !password || !username) {
        throw new Error("email, username and password are required");
      }

      // check for existing user
      const existing = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] },
      });
      if (existing) {
        return res.status(400).json({ error: "User already exists" });
      }

      const hashedPass = await hashPass(password);
      const newUser = await prisma.user.create({
        data: { username, email, password: hashedPass },
      });
      return res.status(200).json({ user: newUser });
    } catch (e) {
      return res.status(400).json({ error: e });
    }
  },
);

export default router;
