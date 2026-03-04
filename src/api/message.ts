import express from "express";
import prisma from "../db";
import { authenticate, AuthRequest } from "../middleware/auth";

const router = express.Router();

// list all posts
router.get("/", async (req, res) => {
	try {
		const posts = await prisma.post.findMany({ include: { author: true } });
		res.json(posts);
	} catch (e) {
		res.status(500).json({ error: e });
	}
});

// get single post by id
router.get("/:id", async (req, res) => {
	const id = Number(req.params.id);
	try {
		const post = await prisma.post.findUnique({
			where: { id },
			include: { author: true },
		});
		if (!post) {
			return res.status(404).json({ error: "Post not found" });
		}
		res.json(post);
	} catch (e) {
		res.status(500).json({ error: e });
	}
});

// create a post (must be authenticated)
router.post("/", authenticate, async (req: AuthRequest, res) => {
	const { title, content } = req.body;
	if (!title) {
		return res.status(400).json({ error: "Title is required" });
	}

	try {
		const userId = req.user?.id;
		const newPost = await prisma.post.create({
			data: {
				title,
				content,
				authorId: userId,
			},
		});
		res.status(201).json(newPost);
	} catch (e) {
		res.status(500).json({ error: e });
	}
});

// update a post (only author)
router.put("/:id", authenticate, async (req: AuthRequest, res) => {
	const id = Number(req.params.id);
	const { title, content } = req.body;

	try {
		const post = await prisma.post.findUnique({ where: { id } });
		if (!post) {
			return res.status(404).json({ error: "Post not found" });
		}
		if (post.authorId !== req.user?.id) {
			return res.status(403).json({ error: "Not authorized" });
		}
		const updated = await prisma.post.update({
			where: { id },
			data: { title, content },
		});
		res.json(updated);
	} catch (e) {
		res.status(500).json({ error: e });
	}
});

// delete a post (only author)
router.delete("/:id", authenticate, async (req: AuthRequest, res) => {
	const id = Number(req.params.id);

	try {
		const post = await prisma.post.findUnique({ where: { id } });
		if (!post) {
			return res.status(404).json({ error: "Post not found" });
		}
		if (post.authorId !== req.user?.id) {
			return res.status(403).json({ error: "Not authorized" });
		}
		await prisma.post.delete({ where: { id } });
		res.json({ message: "Post deleted" });
	} catch (e) {
		res.status(500).json({ error: e });
	}
});

export default router;
