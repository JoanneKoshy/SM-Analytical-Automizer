// server.js — place this in your project ROOT (linkedin-automizer/server.js)
// Run with: node server.js

import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const CLIENT_ID = process.env.VITE_LINKEDIN_CLIENT_ID;
const CLIENT_SECRET = process.env.VITE_LINKEDIN_CLIENT_SECRET;
const REDIRECT_URI = process.env.VITE_REDIRECT_URI || "http://localhost:5173";

// ── Token Exchange ──
app.post("/api/linkedin/token", async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: "Missing code" });

  try {
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    });

    const response = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await response.json();
    if (!response.ok) return res.status(400).json({ error: data.error_description || "Token exchange failed" });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Profile Proxy ──
app.get("/api/linkedin/profile", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const response = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Posts Proxy ──
app.get("/api/linkedin/posts", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const { authorUrn } = req.query;
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const response = await fetch(
      `https://api.linkedin.com/v2/ugcPosts?q=authors&authors=List(${encodeURIComponent(authorUrn)})&count=20`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Restli-Protocol-Version": "2.0.0",
        },
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Create Post Proxy ──
app.post("/api/linkedin/post", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    const response = await fetch("https://api.linkedin.com/v2/ugcPosts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-Restli-Protocol-Version": "2.0.0",
      },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    if (!response.ok) return res.status(400).json(data);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Post Social Actions (likes/comments count) ──
app.get("/api/linkedin/post-stats/:postId", async (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const { postId } = req.params;
  if (!token) return res.status(401).json({ error: "No token" });

  try {
    // Fetch likes
    const likesRes = await fetch(
      `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postId)}/likes?count=0`,
      { headers: { Authorization: `Bearer ${token}`, "X-Restli-Protocol-Version": "2.0.0" } }
    );
    const likesData = await likesRes.json();

    // Fetch comments
    const commentsRes = await fetch(
      `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(postId)}/comments?count=0`,
      { headers: { Authorization: `Bearer ${token}`, "X-Restli-Protocol-Version": "2.0.0" } }
    );
    const commentsData = await commentsRes.json();

    res.json({
      likes: likesData.paging?.total || 0,
      comments: commentsData.paging?.total || 0,
    });
  } catch (err) {
    res.json({ likes: 0, comments: 0 });
  }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`✅ AutoMizer backend running at http://localhost:${PORT}`));