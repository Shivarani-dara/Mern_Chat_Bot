import express from "express";
import dotenv from "dotenv/config";
import cors from "cors";
import connectDB from "./db.js";
import Thread from "./models/Thread.js";
import getGeminiResponse from "./utils/openai.js";
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = 8080;

// Fix CORS - Allow port 5173 (Vite)
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'], // Support both
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Connect to MongoDB
await connectDB();

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port: ${PORT}`);
});

// Create a new thread
app.post("/threads", async (req, res) => {
  try {
    const { title } = req.body;
    
    const thread = new Thread({
      threadId: uuidv4(),
      title: title || "New Thread",
      messages: []
    });
    
    await thread.save();
    
    res.status(201).json({ thread });
  } catch (error) {
    console.error("Create thread error:", error);
    res.status(500).json({ error: "Error creating thread" });
  }
});

// Get all threads
app.get("/threads", async (req, res) => {
  try {
    const threads = await Thread.find()
      .sort({ updatedAt: -1 })
      .select('threadId title createdAt updatedAt');
    
    res.json({ threads });
  } catch (error) {
    console.error("Get threads error:", error);
    res.status(500).json({ error: "Error fetching threads" });
  }
});

// Get a specific thread with all messages
app.get("/threads/:threadId", async (req, res) => {
  try {
    const { threadId } = req.params;
    
    const thread = await Thread.findOne({ threadId });
    
    if (!thread) {
      return res.status(404).json({ error: "Thread not found" });
    }
    
    res.json({ thread });
  } catch (error) {
    console.error("Get thread error:", error);
    res.status(500).json({ error: "Error fetching thread" });
  }
});

// Send a message in a thread
app.post("/threads/:threadId/messages", async (req, res) => {
  try {
    const { threadId } = req.params;
    const { message } = req.body;
    
    console.log('Received request:', { threadId, message });
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }
    
    // Find the thread
    const thread = await Thread.findOne({ threadId });
    
    if (!thread) {
      console.log('Thread not found:', threadId);
      return res.status(404).json({ error: "Thread not found" });
    }
    
    console.log('Found thread:', thread.threadId);
    
    // Add user message
    thread.messages.push({
      role: "user",
      content: message,
      timestamp: new Date()
    });
    
    // Get AI response
    console.log('Sending request to Gemini...');
    const aiResponse = await getGeminiResponse(message);
    console.log('Got Gemini response');
    
    // Add assistant message
    thread.messages.push({
      role: "assistant",
      content: aiResponse,
      timestamp: new Date()
    });
    
    // Update thread title if it's the first message
    if (thread.messages.length === 2) {
      const shortMessage = message.substring(0, 50);
      thread.title = shortMessage + (message.length > 50 ? "..." : "");
    }
    
    await thread.save();
    console.log('Thread saved successfully');
    
    res.json({ 
      thread,
      lastMessage: thread.messages[thread.messages.length - 1]
    });
  } catch (error) {
    console.error("Send message error:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ 
      error: "Error sending message",
      details: error.message 
    });
  }
});

// Delete a thread
app.delete("/threads/:threadId", async (req, res) => {
  try {
    const { threadId } = req.params;
    
    const thread = await Thread.findOneAndDelete({ threadId });
    
    if (!thread) {
      return res.status(404).json({ error: "Thread not found" });
    }
    
    res.json({ message: "Thread deleted successfully" });
  } catch (error) {
    console.error("Delete thread error:", error);
    res.status(500).json({ error: "Error deleting thread" });
  }
});