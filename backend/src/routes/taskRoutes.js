import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

function validId(id) { return mongoose.Types.ObjectId.isValid(id); }
function cleanPayload(body, partial = false) {
  const allowed = {};
  if (Object.hasOwn(body, "title")) {
    if (typeof body.title !== "string" || !body.title.trim()) throw Object.assign(new Error("Title cannot be empty."), { status: 400 });
    allowed.title = body.title.trim();
  } else if (!partial) throw Object.assign(new Error("Title is required."), { status: 400 });
  if (Object.hasOwn(body, "description")) {
    if (typeof body.description !== "string") throw Object.assign(new Error("Description must be text."), { status: 400 });
    allowed.description = body.description.trim();
  }
  if (Object.hasOwn(body, "dueDate")) {
    if (body.dueDate === "" || body.dueDate === null) allowed.dueDate = null;
    else {
      const date = new Date(body.dueDate);
      if (Number.isNaN(date.getTime())) throw Object.assign(new Error("Enter a valid due date."), { status: 400 });
      allowed.dueDate = date;
    }
  }
  if (Object.hasOwn(body, "isCompleted")) {
    if (typeof body.isCompleted !== "boolean") throw Object.assign(new Error("Completion status must be true or false."), { status: 400 });
    allowed.isCompleted = body.isCompleted;
  }
  return allowed;
}

router.get("/", async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json({ tasks });
  } catch (err) { next(err); }
});

router.post("/", async (req, res, next) => {
  try {
    const payload = cleanPayload(req.body || {});
    const task = await Task.create({ ...payload, user: req.userId });
    res.status(201).json({ task });
  } catch (err) { next(err); }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (err) { next(err); }
});

async function updateTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const payload = cleanPayload(req.body || {}, true);
    if (!Object.keys(payload).length) return res.status(400).json({ message: "No valid fields were provided." });
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId }, payload,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (err) { next(err); }
}
router.put("/:id", updateTask);
router.patch("/:id", updateTask);

router.delete("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted successfully.", id: task._id });
  } catch (err) { next(err); }
});

export default router;
