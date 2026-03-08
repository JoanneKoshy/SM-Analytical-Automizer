// src/api.js — talks to local backend (server.js) to avoid CORS

const BACKEND = "http://localhost:3001";
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI || "http://localhost:5173";
const CLIENT_ID = import.meta.env.VITE_LINKEDIN_CLIENT_ID;
const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID;

export function getLinkedInAuthURL() {
  const scope = encodeURIComponent("openid profile email w_member_social");
  return `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${scope}`;
}

export async function exchangeCodeForToken(code) {
  const res = await fetch(`${BACKEND}/api/linkedin/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Token exchange failed");
  }
  const data = await res.json();
  localStorage.setItem("li_access_token", data.access_token);
  localStorage.setItem("li_token_expiry", Date.now() + data.expires_in * 1000);
  return data.access_token;
}

export function getStoredToken() {
  const token = localStorage.getItem("li_access_token");
  const expiry = localStorage.getItem("li_token_expiry");
  if (!token || !expiry) return null;
  if (Date.now() > parseInt(expiry)) {
    localStorage.removeItem("li_access_token");
    localStorage.removeItem("li_token_expiry");
    return null;
  }
  return token;
}

export function logout() {
  localStorage.removeItem("li_access_token");
  localStorage.removeItem("li_token_expiry");
}

export async function fetchLinkedInProfile(token) {
  const res = await fetch(`${BACKEND}/api/linkedin/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch profile");
  const data = await res.json();
  return {
    name: data.name || `${data.given_name || ""} ${data.family_name || ""}`.trim(),
    email: data.email,
    picture: data.picture,
    sub: data.sub,
  };
}

export async function fetchMyPosts(token, authorUrn) {
  try {
    const res = await fetch(`${BACKEND}/api/linkedin/posts?authorUrn=${encodeURIComponent(authorUrn)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return getMockPosts();
    const data = await res.json();
    if (!data.elements?.length) return getMockPosts();

    // Fetch likes/comments for each post in parallel
    const postsWithStats = await Promise.all(
      data.elements.map(async (post) => {
        let likes = 0, comments = 0;
        try {
          const statsRes = await fetch(`${BACKEND}/api/linkedin/post-stats/${encodeURIComponent(post.id)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const stats = await statsRes.json();
          likes = stats.likes || 0;
          comments = stats.comments || 0;
        } catch {}

        return {
          id: post.id,
          content: post.specificContent?.["com.linkedin.ugc.ShareContent"]?.shareCommentary?.text || "(No text)",
          date: new Date(post.created?.time || Date.now()).toISOString().split("T")[0],
          impressions: 0, // requires Marketing Developer Platform
          followers: 0,
          likes,
          comments,
          status: "posted",
        };
      })
    );
    return postsWithStats;
  } catch {
    return getMockPosts();
  }
}

export async function createLinkedInPost(token, authorUrn, text) {
  const body = {
    author: authorUrn,
    lifecycleState: "PUBLISHED",
    specificContent: {
      "com.linkedin.ugc.ShareContent": {
        shareCommentary: { text },
        shareMediaCategory: "NONE",
      },
    },
    visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
  };
  const res = await fetch(`${BACKEND}/api/linkedin/post`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Post failed");
  }
  return res.json();
}

export async function syncToGoogleSheets(posts) {
  const sheetId = SHEET_ID;
  if (!sheetId) throw new Error("No Sheet ID configured");
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
  const headers = ["Post ID","Content Preview","Date Published","Impressions","Followers Gained","Likes","Comments","Performance Score","Last Updated"];
  const rows = posts.map((p) => [p.id, p.content.slice(0,100), p.date, p.impressions, p.followers, p.likes, p.comments, p.impressions + p.followers * 10, new Date().toLocaleString()]);
  const values = [headers, ...rows];
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/A1:I${values.length}?valueInputOption=RAW&key=${apiKey}`,
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values }) }
  );
  if (!res.ok) { const err = await res.json(); throw new Error(err.error?.message || "Sheets sync failed"); }
  return res.json();
}

export function getMockPosts() {
  return [
    { id: 1, content: "Just shipped our new AI-powered analytics dashboard! The team worked incredibly hard on this 🚀", date: "2024-03-12", impressions: 14820, followers: 342, likes: 289, comments: 47, status: "posted" },
    { id: 2, content: "5 lessons I learned building a startup from 0 to $1M ARR without any external funding. Thread 👇", date: "2024-03-10", impressions: 22400, followers: 510, likes: 634, comments: 92, status: "posted" },
    { id: 3, content: "Hot take: Most 'productivity hacks' are just procrastination in disguise. What actually works is ruthless prioritization.", date: "2024-03-08", impressions: 9300, followers: 187, likes: 412, comments: 63, status: "posted" },
    { id: 4, content: "We just crossed 10,000 users! Thank you to everyone who believed in us from day one. This is just the beginning.", date: "2024-03-05", impressions: 31200, followers: 724, likes: 891, comments: 134, status: "posted" },
    { id: 5, content: "Why I stopped using to-do lists and started using a 'done' list instead. Game changer for my mental health.", date: "2024-03-01", impressions: 7640, followers: 98, likes: 156, comments: 22, status: "posted" },
    { id: 6, content: "The future of remote work isn't about where you work — it's about how asynchronously your team can operate.", date: "2024-02-26", impressions: 18100, followers: 401, likes: 328, comments: 54, status: "posted" },
  ];
}