import express from 'express';
import Thread from '../models/Thread.js';
import getGeminiResponse from '../utils/gemini.js';
import verifyToken from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply middleware to all routes
router.use(verifyToken);

// test 
router.post("/test", async (req, res) => {
    try {
        const thread = new Thread({
            "threadId": "xyz",
            "title": "timepass",
            "userId": req.user.userId
        });
        const response = await thread.save();
        res.send(response);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to save in DB" });
    }
});

// Get all threads for the authenticated user
router.get("/thread", async (req, res) => {
    try {
        //descending order of updatedAt...most recent data on top
        const threads = await Thread.find({ userId: req.user.userId }).sort({ updatedAt: -1 });
        res.json({ threads });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to Fetch threads" });
    }
});

// Get Specific thread or chat 
router.get("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;
    try {
        const thread = await Thread.findOne({ threadId, userId: req.user.userId });
        if (!thread) {
            return res.status(404).json({ error: "Thread not Found" }); //client error
        }
        res.send(thread.messages);
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to Fetch Chat" }); // server error
    }
});

// Delete Specific thread or chat 
router.delete("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;
    try {
        const deletedThread = await Thread.findOneAndDelete({ threadId, userId: req.user.userId });

        if (!deletedThread) {
            return res.status(404).json({ error: "Thread not Found" });
        }
        res.status(200).json({ success: "Thread deleted successfully" });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to delete thread" });
    }
});

// POST method for chat, message from user and reply from Gemini API 
router.post("/chat", async (req, res) => {
    const { threadId, message } = req.body;
    // check for thread exists or not 
    if (!threadId || !message)
        return res.status(400).json({ error: "Chat not Found" });
    try {// check for thread in db

        let thread = await Thread.findOne({ threadId, userId: req.user.userId });

        if (!thread) {
            // create a new thread in DB 
            thread = new Thread({
                threadId,
                title: message,
                userId: req.user.userId,
                messages: [{ role: "user", content: message }]
            });
        } else {
            thread.messages.push({ role: "user", content: message });
        }
        // send to gemini API - in function call and get response from API 
        const assistantReply = await getGeminiResponse(message);

        thread.messages.push({ role: "assistant", content: assistantReply });
        thread.updatedAt = new Date();

        await thread.save(); // save in DB
        res.json({ res: assistantReply });
    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "something went wrong" });
    }
});

export default router;