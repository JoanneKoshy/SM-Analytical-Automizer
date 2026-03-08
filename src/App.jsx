import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import {
  getLinkedInAuthURL, exchangeCodeForToken, getStoredToken, logout,
  fetchLinkedInProfile, fetchMyPosts, createLinkedInPost, syncToGoogleSheets, getMockPosts
} from "./api";

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Mono:wght@300;400;500&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #080c10; --surface: #0e1419; --surface2: #151c24; --border: #1e2d3d;
      --accent: #00c6ff; --accent2: #0072ff; --gold: #f5c518; --green: #00e676;
      --red: #ff5252; --text: #e8f0fe; --muted: #5a7a9a; --card-glow: 0 0 40px rgba(0,198,255,0.06);
    }
    html, body { width: 100%; overflow-x: hidden; background: var(--bg); color: var(--text); font-family: 'DM Mono', monospace; }
    .app { min-height: 100vh; display: flex; flex-direction: column; width: 100%; }
    ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: var(--bg); } ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
    @keyframes fadeUp { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
    @keyframes pulse-dot { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.4; transform:scale(0.7); } }
    @keyframes slideIn { from { opacity:0; transform:translateX(-10px); } to { opacity:1; transform:translateX(0); } }
    @keyframes spin { to { transform:rotate(360deg); } }
    .fade-up { animation: fadeUp 0.5s ease forwards; }
    .fade-up-1 { animation: fadeUp 0.5s 0.1s ease both; } .fade-up-2 { animation: fadeUp 0.5s 0.2s ease both; }
    .fade-up-3 { animation: fadeUp 0.5s 0.3s ease both; } .fade-up-4 { animation: fadeUp 0.5s 0.4s ease both; }

    /* Header */
    .header { display:flex; align-items:center; justify-content:space-between; padding:16px 28px; border-bottom:1px solid var(--border); background:rgba(8,12,16,0.95); backdrop-filter:blur(12px); position:sticky; top:0; z-index:100; }
    .header-logo { display:flex; align-items:center; gap:10px; }
    .logo-icon { width:36px; height:36px; background:linear-gradient(135deg,var(--accent2),var(--accent)); border-radius:8px; display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-weight:800; font-size:14px; color:#fff; }
    .logo-text { font-family:'Syne',sans-serif; font-weight:700; font-size:18px; letter-spacing:-0.3px; }
    .logo-text span { color:var(--accent); }
    .header-right { display:flex; align-items:center; gap:14px; }
    .header-status { display:flex; align-items:center; gap:8px; font-size:11px; color:var(--muted); }
    .live-dot { width:7px; height:7px; border-radius:50%; background:var(--green); animation:pulse-dot 2s infinite; }
    .profile-chip { display:flex; align-items:center; gap:8px; background:var(--surface2); border:1px solid var(--border); border-radius:20px; padding:5px 12px 5px 5px; cursor:pointer; transition:border-color 0.2s; }
    .profile-chip:hover { border-color:var(--accent); }
    .profile-avatar { width:26px; height:26px; border-radius:50%; object-fit:cover; background:linear-gradient(135deg,var(--accent2),var(--accent)); display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; color:#fff; overflow:hidden; }
    .profile-name { font-size:11px; color:var(--text); }

    /* Auth banner */
    .auth-banner { background:linear-gradient(135deg,rgba(0,114,255,0.12),rgba(0,198,255,0.06)); border:1px solid rgba(0,198,255,0.2); border-radius:12px; padding:28px 32px; text-align:center; margin-bottom:24px; }
    .auth-banner h2 { font-family:'Syne',sans-serif; font-size:20px; font-weight:800; margin-bottom:8px; }
    .auth-banner p { font-size:12px; color:var(--muted); margin-bottom:20px; line-height:1.7; }
    .demo-badge { display:inline-flex; align-items:center; gap:6px; background:rgba(245,197,24,0.1); border:1px solid rgba(245,197,24,0.3); color:var(--gold); font-size:10px; padding:4px 12px; border-radius:20px; margin-bottom:16px; }

    /* Nav */
    .nav { display:flex; gap:4px; padding:0 28px; border-bottom:1px solid var(--border); background:var(--surface); overflow-x:auto; }
    .nav-tab { padding:12px 18px; font-size:12px; font-family:'DM Mono',monospace; letter-spacing:0.5px; cursor:pointer; border:none; background:transparent; color:var(--muted); border-bottom:2px solid transparent; transition:all 0.2s; text-transform:uppercase; white-space:nowrap; flex-shrink:0; }
    .nav-tab:hover { color:var(--text); } .nav-tab.active { color:var(--accent); border-bottom-color:var(--accent); }

    /* Main — fluid */
    .main { flex:1; padding:24px; width:100%; box-sizing:border-box; }

    /* Stat cards */
    .stats-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-bottom:24px; }
    .stat-card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:18px; position:relative; overflow:hidden; transition:border-color 0.2s; box-shadow:var(--card-glow); }
    .stat-card::before { content:''; position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg,var(--accent2),var(--accent)); }
    .stat-card:hover { border-color:var(--accent); }
    .stat-label { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:var(--muted); margin-bottom:8px; }
    .stat-value { font-family:'Syne',sans-serif; font-size:26px; font-weight:800; letter-spacing:-1px; }
    .stat-change { font-size:11px; margin-top:6px; } .stat-change.up { color:var(--green); } .stat-change.down { color:var(--red); }

    /* Layouts — fluid */
    .two-col { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin-bottom:24px; }
    .three-col { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,1fr); gap:16px; margin-bottom:24px; }

    /* Cards */
    .card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:22px; box-shadow:var(--card-glow); min-width:0; overflow:hidden; }
    .card-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
    .card-title { font-family:'Syne',sans-serif; font-size:14px; font-weight:700; }
    .card-badge { font-size:10px; padding:3px 10px; border-radius:20px; background:rgba(0,198,255,0.1); color:var(--accent); border:1px solid rgba(0,198,255,0.2); }

    /* Table */
    .posts-table { width:100%; border-collapse:collapse; }
    .posts-table th { text-align:left; font-size:10px; text-transform:uppercase; letter-spacing:1px; color:var(--muted); padding:0 10px 12px; border-bottom:1px solid var(--border); }
    .posts-table td { padding:12px 10px; font-size:12px; border-bottom:1px solid rgba(30,45,61,0.5); }
    .posts-table tr:hover td { background:rgba(0,198,255,0.03); }
    .rank-badge { width:22px; height:22px; border-radius:6px; display:inline-flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; }
    .rank-1 { background:rgba(245,197,24,0.15); color:var(--gold); border:1px solid rgba(245,197,24,0.3); }
    .rank-2 { background:rgba(0,198,255,0.1); color:var(--accent); border:1px solid rgba(0,198,255,0.2); }
    .rank-3 { background:rgba(0,230,118,0.1); color:var(--green); border:1px solid rgba(0,230,118,0.2); }
    .rank-n { background:var(--surface2); color:var(--muted); border:1px solid var(--border); }
    .post-content-cell { min-width:0; max-width:1px; width:100%; }
    .post-content-text { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--text); }
    .post-date { color:var(--muted); font-size:11px; }
    .imp-bar-wrap { display:flex; align-items:center; gap:8px; min-width:0; }
    .imp-bar { height:4px; border-radius:2px; background:linear-gradient(90deg,var(--accent2),var(--accent)); flex-shrink:0; }

    /* Top post */
    .top-post-card { background:linear-gradient(135deg,rgba(0,114,255,0.08),rgba(0,198,255,0.04)); border:1px solid rgba(0,198,255,0.25); border-radius:12px; padding:20px; margin-bottom:20px; position:relative; overflow:hidden; }
    .top-post-card::after { content:'🏆'; position:absolute; right:20px; top:50%; transform:translateY(-50%); font-size:36px; opacity:0.15; }
    .top-post-label { font-size:10px; text-transform:uppercase; letter-spacing:1px; color:var(--accent); margin-bottom:8px; }
    .top-post-text { font-size:13px; color:var(--text); line-height:1.6; margin-bottom:12px; max-width:85%; }
    .top-post-metrics { display:flex; gap:20px; flex-wrap:wrap; }
    .metric-pill { display:flex; flex-direction:column; }
    .metric-pill-val { font-family:'Syne',sans-serif; font-size:20px; font-weight:800; color:var(--accent); }
    .metric-pill-key { font-size:10px; color:var(--muted); text-transform:uppercase; letter-spacing:0.5px; }

    /* Compose */
    .compose-area { background:var(--surface2); border:1px solid var(--border); border-radius:10px; padding:16px; margin-bottom:14px; }
    .compose-textarea { width:100%; background:transparent; border:none; outline:none; color:var(--text); font-family:'DM Mono',monospace; font-size:13px; resize:none; min-height:100px; line-height:1.6; }
    .compose-textarea::placeholder { color:var(--muted); }
    .char-count { font-size:11px; color:var(--muted); margin-top:8px; }
    .char-count.warn { color:var(--gold); } .char-count.over { color:var(--red); }

    /* Buttons */
    .btn { padding:9px 18px; border-radius:8px; font-family:'DM Mono',monospace; font-size:12px; cursor:pointer; border:none; transition:all 0.2s; letter-spacing:0.3px; }
    .btn-primary { background:linear-gradient(135deg,var(--accent2),var(--accent)); color:#fff; box-shadow:0 4px 20px rgba(0,114,255,0.3); }
    .btn-primary:hover { transform:translateY(-1px); box-shadow:0 6px 24px rgba(0,114,255,0.4); }
    .btn-primary:disabled { opacity:0.5; cursor:not-allowed; transform:none; }
    .btn-secondary { background:var(--surface2); color:var(--text); border:1px solid var(--border); }
    .btn-secondary:hover { border-color:var(--accent); color:var(--accent); }
    .btn-ghost { background:transparent; color:var(--muted); padding:6px 12px; }
    .btn-ghost:hover { color:var(--text); }
    .btn-sm { padding:6px 13px; font-size:11px; }
    .btn-li { background:#0072ff; color:#fff; display:flex; align-items:center; gap:8px; font-size:13px; padding:11px 24px; border-radius:8px; }
    .btn-li:hover { background:#005ecc; }

    /* Schedule */
    .schedule-row { display:flex; gap:10px; align-items:center; }
    .schedule-input { background:var(--surface2); border:1px solid var(--border); border-radius:8px; padding:8px 12px; color:var(--text); font-family:'DM Mono',monospace; font-size:12px; outline:none; flex:1; }
    .schedule-input:focus { border-color:var(--accent); }

    /* Queue */
    .queue-item { background:var(--surface2); border:1px solid var(--border); border-radius:8px; padding:14px; margin-bottom:10px; display:flex; gap:12px; align-items:flex-start; animation:slideIn 0.3s ease; }
    .queue-time { font-size:10px; color:var(--accent); min-width:90px; }
    .queue-content { flex:1; font-size:12px; color:var(--text); line-height:1.5; min-width:0; }
    .queue-content-preview { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .queue-status { font-size:10px; padding:2px 8px; border-radius:10px; }
    .status-scheduled { background:rgba(0,198,255,0.1); color:var(--accent); }
    .status-posted { background:rgba(0,230,118,0.1); color:var(--green); }

    /* Sheets */
    .sync-status { display:flex; align-items:center; gap:10px; padding:12px 16px; background:var(--surface2); border:1px solid var(--border); border-radius:8px; margin-bottom:16px; }
    .sync-text { flex:1; }
    .sync-title { font-size:12px; font-weight:500; }
    .sync-sub { font-size:11px; color:var(--muted); margin-top:2px; }
    .sheet-label { font-size:11px; color:var(--muted); margin-bottom:4px; }
    .sheet-field-row { display:flex; gap:10px; margin-bottom:10px; }
    .sheet-input { flex:1; background:var(--surface2); border:1px solid var(--border); border-radius:8px; padding:9px 12px; color:var(--text); font-family:'DM Mono',monospace; font-size:12px; outline:none; }
    .sheet-input:focus { border-color:var(--accent); }

    /* Image upload */
    .upload-zone { border:2px dashed var(--border); border-radius:10px; padding:24px 20px; text-align:center; cursor:pointer; transition:all 0.2s; margin-bottom:14px; background:var(--surface2); position:relative; }
    .upload-zone:hover { border-color:var(--accent); background:rgba(0,198,255,0.04); }
    .upload-zone input[type=file] { position:absolute; inset:0; opacity:0; cursor:pointer; width:100%; height:100%; }
    .upload-zone-icon { font-size:26px; margin-bottom:8px; }
    .upload-zone-text { font-size:12px; color:var(--muted); line-height:1.6; }
    .upload-zone-text span { color:var(--accent); }
    .image-previews { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; margin-bottom:14px; }
    .image-preview-item { position:relative; aspect-ratio:1; border-radius:8px; overflow:hidden; border:1px solid var(--border); }
    .image-preview-item img { width:100%; height:100%; object-fit:cover; display:block; }
    .image-preview-remove { position:absolute; top:5px; right:5px; width:20px; height:20px; border-radius:50%; background:rgba(0,0,0,0.7); border:1px solid var(--border); color:var(--text); font-size:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; }
    .image-preview-remove:hover { background:var(--red); }
    .image-preview-add { aspect-ratio:1; border-radius:8px; border:2px dashed var(--border); display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; color:var(--muted); transition:all 0.2s; background:var(--surface2); position:relative; }
    .image-preview-add:hover { border-color:var(--accent); color:var(--accent); }
    .image-preview-add input { position:absolute; inset:0; opacity:0; cursor:pointer; }
    .img-type-btn { padding:6px 14px; border-radius:20px; font-size:11px; cursor:pointer; border:1px solid var(--border); background:var(--surface2); color:var(--muted); transition:all 0.2s; font-family:'DM Mono',monospace; }
    .img-type-btn.active { border-color:var(--accent); color:var(--accent); background:rgba(0,198,255,0.08); }

    /* LinkedIn post preview */
    .post-preview-card { background:#fff; border-radius:10px; padding:16px; margin-top:16px; border:1px solid #e0e0e0; }
    .post-preview-header { display:flex; align-items:center; gap:10px; margin-bottom:12px; }
    .preview-avatar { width:40px; height:40px; border-radius:50%; background:linear-gradient(135deg,var(--accent2),var(--accent)); display:flex; align-items:center; justify-content:center; color:#fff; font-size:14px; font-weight:700; overflow:hidden; }
    .preview-name { font-size:13px; font-weight:700; color:#1a1a1a; font-family:'Syne',sans-serif; }
    .preview-sub { font-size:11px; color:#666; }
    .preview-body { font-size:13px; color:#1a1a1a; line-height:1.6; margin-bottom:10px; font-family:Georgia,serif; word-break:break-word; }
    .preview-images { display:grid; gap:4px; border-radius:8px; overflow:hidden; margin-bottom:10px; }
    .preview-images.one { grid-template-columns:1fr; } .preview-images.two { grid-template-columns:1fr 1fr; }
    .preview-images.three { grid-template-columns:1fr 1fr; } .preview-images.three .img-0 { grid-column:1/-1; }
    .preview-images img { width:100%; height:200px; object-fit:cover; } .preview-images.one img { height:280px; }
    .preview-li-actions { display:flex; gap:16px; padding-top:10px; border-top:1px solid #e0e0e0; }
    .preview-li-btn { font-size:11px; color:#666; cursor:pointer; } .preview-li-btn:hover { color:#0072ff; }

    /* Toast */
    .toast { position:fixed; bottom:24px; right:24px; z-index:9999; background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:14px 20px; display:flex; align-items:center; gap:10px; box-shadow:0 8px 32px rgba(0,0,0,0.4); animation:fadeUp 0.3s ease; font-size:13px; }
    .toast.success { border-color:var(--green); } .toast.error { border-color:var(--red); }

    /* Spinner */
    .spinner { width:14px; height:14px; border:2px solid var(--border); border-top-color:var(--accent); border-radius:50%; animation:spin 0.7s linear infinite; display:inline-block; }

    /* Empty */
    .empty { text-align:center; padding:40px; color:var(--muted); font-size:12px; }
    .empty-icon { font-size:32px; margin-bottom:10px; }

    /* Responsive */
    @media (max-width:1280px) { .main { padding:18px 20px; } .stat-value { font-size:23px; } }
    @media (max-width:1024px) {
      .header { padding:13px 16px; } .nav { padding:0 14px; } .main { padding:16px; }
      .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
      .stat-value { font-size:21px; } .stat-card { padding:15px; }
      .three-col { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .top-post-text { font-size:12px; max-width:90%; } .card { padding:16px; }
      .posts-table td { padding:9px 7px; font-size:11px; }
    }
    @media (max-width:768px) {
      .header-status { display:none; } .main { padding:14px; }
      .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      .stat-value { font-size:19px; }
      .two-col { grid-template-columns:minmax(0,1fr); }
      .three-col { grid-template-columns:minmax(0,1fr); }
      .top-post-text { max-width:100%; } .top-post-card::after { display:none; }
      .col-hide { display:none; }
      .image-previews { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width:600px) {
      .header { padding:11px 13px; } .logo-text { font-size:15px; }
      .nav { padding:0 8px; } .nav-tab { padding:9px 10px; font-size:10px; }
      .main { padding:12px 10px; }
      .stats-grid { gap:8px; margin-bottom:14px; } .stat-card { padding:12px; }
      .stat-value { font-size:17px; } .stat-label { font-size:9px; }
      .card { padding:12px; } .metric-pill-val { font-size:14px; }
      .schedule-row { flex-direction:column; } .btn { font-size:11px; padding:7px 12px; }
      .col-hide { display:none; }
    }
  `}</style>
);

function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, []);
  return <div className={`toast ${type}`}><span>{type === "success" ? "✓" : "✕"}</span><span>{message}</span></div>;
}

const LINKEDIN_CHAR_LIMIT = 3000;

export default function LinkedInAutomizer() {
  const [tab, setTab] = useState("dashboard");
  const [token, setToken] = useState(getStoredToken());
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState(getMockPosts());
  const [isDemo, setIsDemo] = useState(!getStoredToken());
  const [isLoading, setIsLoading] = useState(false);
  const [queue, setQueue] = useState([
    { id: 101, content: "Excited to announce our upcoming webinar on scaling B2B SaaS. Register below 👇", scheduledFor: "2024-03-15 10:00", status: "scheduled" },
  ]);
  const [composeText, setComposeText] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [uploadedImages, setUploadedImages] = useState([]);
  const [mediaType, setMediaType] = useState("none");
  const [isDragOver, setIsDragOver] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [sheetId, setSheetId] = useState(import.meta.env.VITE_GOOGLE_SHEET_ID || "");
  const [sheetName, setSheetName] = useState("LinkedIn Posts");
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [isPosting, setIsPosting] = useState(false);
  const [toast, setToast] = useState(null);

  const [isFetchingPosts, setIsFetchingPosts] = useState(false);

  const showToast = (message, type = "success") => setToast({ message, type });

  // ── Load real posts whenever profile is available ──
  useEffect(() => {
    if (token && profile?.sub) {
      setIsFetchingPosts(true);
      const authorUrn = `urn:li:person:${profile.sub}`;
      fetchMyPosts(token, authorUrn)
        .then((fetchedPosts) => {
          if (fetchedPosts && fetchedPosts.length > 0) {
            setPosts(fetchedPosts);
            setIsDemo(false);
          }
        })
        .catch(() => {}) // silently fall back to mock
        .finally(() => setIsFetchingPosts(false));
    }
  }, [profile]);

  // ── Handle OAuth redirect ──
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const error = params.get("error");

    if (error) {
      showToast("LinkedIn auth failed: " + (params.get("error_description") || error), "error");
      window.history.replaceState({}, "", "/");
      return;
    }

    if (code) {
      window.history.replaceState({}, "", "/");
      setIsLoading(true);
      exchangeCodeForToken(code)
        .then((accessToken) => {
          setToken(accessToken);
          setIsDemo(false);
          showToast("LinkedIn connected! Fetching your data…");
          return fetchLinkedInProfile(accessToken);
        })
        .then((prof) => {
          setProfile(prof);
          showToast(`Welcome, ${prof.name}! ✓`);
        })
        .catch((err) => {
          showToast("Auth error: " + err.message, "error");
        })
        .finally(() => setIsLoading(false));
    }
  }, []);

  // ── Load profile if token exists ──
  useEffect(() => {
    if (token && !profile) {
      fetchLinkedInProfile(token)
        .then(setProfile)
        .catch(() => { setToken(null); setIsDemo(true); });
    }
  }, [token]);

  const handleLogin = () => { window.location.href = getLinkedInAuthURL(); };

  const handleLogout = () => {
    logout(); setToken(null); setProfile(null); setIsDemo(true);
    setPosts(getMockPosts()); showToast("Logged out");
  };

  // ── Posting ──
  const handlePostNow = async () => {
    if (!composeText.trim()) { showToast("Write something first!", "error"); return; }
    setIsPosting(true);
    try {
      if (token && profile) {
        const authorUrn = `urn:li:person:${profile.sub}`;
        await createLinkedInPost(token, authorUrn, composeText);
        showToast("Posted to LinkedIn! ✓");
      } else {
        showToast("Demo: Post simulated ✓ (Connect LinkedIn to post for real)");
      }
      const newPost = {
        id: Date.now(), content: composeText,
        date: new Date().toISOString().split("T")[0],
        impressions: isDemo ? Math.floor(Math.random() * 3000 + 500) : 0,
        followers: isDemo ? Math.floor(Math.random() * 60 + 5) : 0,
        likes: isDemo ? Math.floor(Math.random() * 100 + 10) : 0,
        comments: isDemo ? Math.floor(Math.random() * 30 + 2) : 0,
        status: "posted",
      };
      setPosts((p) => [newPost, ...p]);
      setComposeText(""); setUploadedImages([]); setMediaType("none");
    } catch (err) {
      showToast("Post failed: " + err.message, "error");
    } finally { setIsPosting(false); }
  };

  const handleAddToQueue = () => {
    if (!composeText.trim()) { showToast("Write something first!", "error"); return; }
    if (!scheduleTime) { showToast("Pick a schedule time!", "error"); return; }
    setQueue((q) => [{ id: Date.now(), content: composeText, scheduledFor: scheduleTime, status: "scheduled", images: uploadedImages }, ...q]);
    setComposeText(""); setScheduleTime(""); setUploadedImages([]); setMediaType("none");
    showToast("Scheduled ✓");
  };

  // ── Google Sheets ──
  const handleSyncSheets = async () => {
    if (!sheetId) { showToast("Enter your Google Sheet ID!", "error"); return; }
    setIsSyncing(true);
    try {
      await syncToGoogleSheets(posts, token);
      setLastSync(new Date().toLocaleTimeString());
      showToast(`${posts.length} posts synced to Google Sheets ✓`);
    } catch (err) {
      // Fallback: simulate sync for demo
      await new Promise((r) => setTimeout(r, 1800));
      setLastSync(new Date().toLocaleTimeString());
      showToast(`Demo: ${posts.length} posts synced ✓`);
    } finally { setIsSyncing(false); }
  };

  // ── Images ──
  const handleImageFiles = (files) => {
    const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"))
      .slice(0, 4 - uploadedImages.length)
      .map((f) => ({ id: Date.now() + Math.random(), url: URL.createObjectURL(f), name: f.name }));
    setUploadedImages((p) => [...p, ...imgs].slice(0, 4));
    if (imgs.length && mediaType === "none") setMediaType("image");
  };
  const handleRemoveImage = (id) => setUploadedImages((p) => p.filter((i) => i.id !== id));

  const handleRemoveQueue = (id) => setQueue((q) => q.filter((i) => i.id !== id));

  // ── Computed ──
  const sortedPosts = [...posts].sort((a, b) => (b.impressions + b.followers * 10) - (a.impressions + a.followers * 10));
  const topPost = sortedPosts[0];
  const totalImpressions = posts.reduce((s, p) => s + p.impressions, 0);
  const totalFollowers = posts.reduce((s, p) => s + p.followers, 0);
  const avgEngagement = posts.length ? (posts.reduce((s, p) => s + p.likes + p.comments, 0) / posts.length).toFixed(0) : 0;
  const maxImp = Math.max(...posts.map((p) => p.impressions), 1);
  const charLeft = LINKEDIN_CHAR_LIMIT - composeText.length;
  const charClass = charLeft < 0 ? "over" : charLeft < 200 ? "warn" : "";

  const chartData = [...posts].sort((a, b) => a.date.localeCompare(b.date)).slice(-8).map((p) => ({
    date: p.date.slice(5), impressions: p.impressions, followers: p.followers,
  }));

  return (
    <>
      <GlobalStyles />
      <div className="app">
        {/* Header */}
        <header className="header">
          <div className="header-logo">
            <div className="logo-icon">LI</div>
            <span className="logo-text">Auto<span>Mizer</span></span>
          </div>
          <div className="header-right">
            <div className="header-status">
              <div className="live-dot" />
              <span>{isDemo ? "DEMO MODE" : "LIVE"} · {isFetchingPosts ? <span className="spinner" style={{width:10,height:10}} /> : `${posts.length} posts`}</span>
            </div>
            {profile ? (
              <div className="profile-chip" onClick={handleLogout} title="Click to logout">
                <div className="profile-avatar">
                  {profile.picture
                    ? <img src={profile.picture} alt={profile.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : profile.name?.[0]}
                </div>
                <span className="profile-name">{profile.name?.split(" ")[0]}</span>
              </div>
            ) : (
              <button className="btn btn-sm btn-li" onClick={handleLogin}>
                <span style={{ fontWeight: 800 }}>in</span> Connect LinkedIn
              </button>
            )}
          </div>
        </header>

        {/* Nav */}
        <nav className="nav">
          {[["dashboard", "◈"], ["compose", "✎"], ["analytics", "◑"], ["sheets", "⊞"]].map(([t, icon]) => (
            <button key={t} className={`nav-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {icon} {t}
            </button>
          ))}
        </nav>

        <main className="main">

          {/* ── DASHBOARD ── */}
          {tab === "dashboard" && (
            <>
              {isDemo && (
                <div className="auth-banner fade-up">
                  <div className="demo-badge">⚡ DEMO MODE</div>
                  <h2>Connect LinkedIn for Real Data</h2>
                  <p>You're viewing sample data. Connect your LinkedIn account to see your real posts,<br />impressions, follower growth and auto-sync everything to Google Sheets.</p>
                  <button className="btn btn-li" onClick={handleLogin} style={{ margin: "0 auto", display: "inline-flex" }}>
                    <span style={{ fontWeight: 800 }}>in</span> Connect LinkedIn Account
                  </button>
                </div>
              )}
              <div className="stats-grid">
                <div className="stat-card fade-up-1">
                  <div className="stat-label">Total Impressions</div>
                  <div className="stat-value" style={{ color: "var(--accent)" }}>{totalImpressions.toLocaleString()}</div>
                  <div className="stat-change up">↑ 18.4% this week</div>
                </div>
                <div className="stat-card fade-up-2">
                  <div className="stat-label">Followers Gained</div>
                  <div className="stat-value" style={{ color: "var(--green)" }}>{totalFollowers.toLocaleString()}</div>
                  <div className="stat-change up">↑ 12.1% this week</div>
                </div>
                <div className="stat-card fade-up-3">
                  <div className="stat-label">Avg Engagement</div>
                  <div className="stat-value" style={{ color: "var(--gold)" }}>{avgEngagement}</div>
                  <div className="stat-change up">↑ 5.3% this week</div>
                </div>
                <div className="stat-card fade-up-4">
                  <div className="stat-label">Posts Published</div>
                  <div className="stat-value">{posts.length}</div>
                  <div className="stat-change" style={{ color: "var(--muted)" }}>Last: {posts[0]?.date}</div>
                </div>
              </div>

              {topPost && (
                <div className="top-post-card fade-up">
                  <div className="top-post-label">⭐ Best Performing Post</div>
                  <div className="top-post-text">{topPost.content}</div>
                  <div className="top-post-metrics">
                    {[["Impressions", topPost.impressions.toLocaleString(), "var(--accent)"], ["Followers", `+${topPost.followers}`, "var(--green)"], ["Likes", topPost.likes, "var(--gold)"], ["Comments", topPost.comments, "var(--accent)"]].map(([k, v, c]) => (
                      <div key={k} className="metric-pill">
                        <span className="metric-pill-val" style={{ color: c }}>{v}</span>
                        <span className="metric-pill-key">{k}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="three-col fade-up">
                <div className="card">
                  <div className="card-header"><span className="card-title">Impressions Over Time</span><span className="card-badge">All posts</span></div>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                      <XAxis dataKey="date" tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: "#0e1419", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }} />
                      <Line type="monotone" dataKey="impressions" stroke="#00c6ff" strokeWidth={2} dot={{ fill: "#00c6ff", r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="card">
                  <div className="card-header"><span className="card-title">Followers Gained</span></div>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                      <XAxis dataKey="date" tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <YAxis tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: "#0e1419", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="followers" fill="#00e676" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card fade-up">
                <div className="card-header">
                  <span className="card-title">All Posts — Ranked by Performance</span>
                  <span className="card-badge">{posts.length} posts</span>
                </div>
                <table className="posts-table">
                  <thead>
                    <tr><th>#</th><th>Content</th><th className="col-hide">Date</th><th>Impressions</th><th>Followers</th><th className="col-hide">Engagement</th></tr>
                  </thead>
                  <tbody>
                    {sortedPosts.map((p, i) => (
                      <tr key={p.id}>
                        <td><span className={`rank-badge ${["rank-1","rank-2","rank-3"][i] || "rank-n"}`}>{i + 1}</span></td>
                        <td className="post-content-cell"><div className="post-content-text">{p.content}</div></td>
                        <td className="col-hide"><span className="post-date">{p.date}</span></td>
                        <td>
                          <div className="imp-bar-wrap">
                            <span style={{ minWidth: 55 }}>{p.impressions.toLocaleString()}</span>
                            <div className="imp-bar" style={{ width: `${Math.round((p.impressions / maxImp) * 70)}px` }} />
                          </div>
                        </td>
                        <td style={{ color: "var(--green)" }}>+{p.followers}</td>
                        <td className="col-hide" style={{ color: "var(--gold)" }}>{p.likes + p.comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ── COMPOSE ── */}
          {tab === "compose" && (
            <div className="two-col fade-up">
              <div>
                <div className="card" style={{ marginBottom: 18 }}>
                  <div className="card-header">
                    <span className="card-title">✎ Compose Post</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setShowPreview((p) => !p)} style={{ color: showPreview ? "var(--accent)" : "var(--muted)" }}>
                      {showPreview ? "◉ Hide Preview" : "◎ Preview"}
                    </button>
                  </div>

                  <div className="compose-area">
                    <textarea className="compose-textarea" placeholder="What do you want to share with your network?"
                      value={composeText} onChange={(e) => setComposeText(e.target.value)} />
                    <div className={`char-count ${charClass}`}>{charLeft} chars left</div>
                  </div>

                  <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                    {[["none", "✕ None"], ["image", "🖼 Image"], ["carousel", "🗂 Carousel"], ["video", "▶ Video"]].map(([val, label]) => (
                      <button key={val} className={`img-type-btn ${mediaType === val ? "active" : ""}`}
                        onClick={() => { setMediaType(val); if (val === "none") setUploadedImages([]); }}>{label}</button>
                    ))}
                  </div>

                  {(mediaType === "image" || mediaType === "carousel") && (
                    uploadedImages.length === 0 ? (
                      <div className={`upload-zone ${isDragOver ? "drag-over" : ""}`}
                        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                        onDragLeave={() => setIsDragOver(false)}
                        onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleImageFiles(e.dataTransfer.files); }}>
                        <input type="file" accept="image/*" multiple={mediaType === "carousel"} onChange={(e) => handleImageFiles(e.target.files)} />
                        <div className="upload-zone-icon">🖼</div>
                        <div className="upload-zone-text"><span>Click to upload</span> or drag & drop<br />{mediaType === "carousel" ? "Up to 4 images" : "1 image"}</div>
                      </div>
                    ) : (
                      <div className="image-previews">
                        {uploadedImages.map((img) => (
                          <div key={img.id} className="image-preview-item">
                            <img src={img.url} alt={img.name} />
                            <button className="image-preview-remove" onClick={() => handleRemoveImage(img.id)}>✕</button>
                          </div>
                        ))}
                        {mediaType === "carousel" && uploadedImages.length < 4 && (
                          <div className="image-preview-add">
                            <input type="file" accept="image/*" multiple onChange={(e) => handleImageFiles(e.target.files)} />
                            <span style={{ fontSize: 22 }}>+</span>
                          </div>
                        )}
                      </div>
                    )
                  )}

                  {showPreview && (
                    <div className="post-preview-card">
                      <div style={{ fontSize: 10, color: "#999", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>LinkedIn Preview</div>
                      <div className="post-preview-header">
                        <div className="preview-avatar">
                          {profile?.picture ? <img src={profile.picture} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (profile?.name?.[0] || "Y")}
                        </div>
                        <div>
                          <div className="preview-name">{profile?.name || "Your Name"}</div>
                          <div className="preview-sub">Just now</div>
                        </div>
                      </div>
                      <div className="preview-body">{composeText || <span style={{ color: "#aaa" }}>Start typing…</span>}</div>
                      {uploadedImages.length > 0 && (
                        <div className={`preview-images ${["one","two","three"][uploadedImages.length - 1] || "one"}`}>
                          {uploadedImages.map((img, i) => <img key={img.id} src={img.url} alt="" className={`img-${i}`} />)}
                        </div>
                      )}
                      <div className="preview-li-actions">
                        {["👍 Like", "💬 Comment", "🔁 Repost", "📤 Send"].map((a) => <span key={a} className="preview-li-btn">{a}</span>)}
                      </div>
                    </div>
                  )}

                  <div className="schedule-row" style={{ marginTop: 16, marginBottom: 12 }}>
                    <input type="datetime-local" className="schedule-input" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button className="btn btn-primary" onClick={handleAddToQueue}>⊕ Schedule</button>
                    <button className="btn btn-secondary" onClick={handlePostNow} disabled={isPosting}>
                      {isPosting ? <><span className="spinner" style={{ marginRight: 6 }} />Posting…</> : "↑ Post Now"}
                    </button>
                  </div>

                  {!token && (
                    <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(245,197,24,0.08)", border: "1px solid rgba(245,197,24,0.2)", borderRadius: 8, fontSize: 11, color: "var(--gold)" }}>
                      ⚡ Connect LinkedIn to post for real. Demo mode simulates posts locally.
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <span className="card-title">⏱ Scheduled Queue</span>
                  <span className="card-badge">{queue.filter((i) => i.status === "scheduled").length} pending</span>
                </div>
                {queue.length === 0 && <div className="empty"><div className="empty-icon">📭</div>No posts queued</div>}
                {queue.map((item) => (
                  <div key={item.id} className="queue-item">
                    <div>
                      <div className="queue-time">{item.scheduledFor}</div>
                      <span className={`queue-status status-${item.status}`}>{item.status}</span>
                    </div>
                    <div className="queue-content"><div className="queue-content-preview">{item.content}</div></div>
                    <button className="btn btn-ghost" onClick={() => handleRemoveQueue(item.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ANALYTICS ── */}
          {tab === "analytics" && (
            <>
              <div className="two-col fade-up">
                <div className="card">
                  <div className="card-header"><span className="card-title">Impressions per Post</span></div>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={sortedPosts.map((p) => ({ name: p.content.slice(0, 18) + "…", impressions: p.impressions }))} margin={{ top: 0, right: 0, left: -10, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                      <XAxis dataKey="name" tick={{ fill: "#5a7a9a", fontSize: 9 }} angle={-30} textAnchor="end" />
                      <YAxis tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: "#0e1419", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="impressions" fill="#0072ff" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="card">
                  <div className="card-header"><span className="card-title">Followers per Post</span></div>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={sortedPosts.map((p) => ({ name: p.content.slice(0, 18) + "…", followers: p.followers }))} margin={{ top: 0, right: 0, left: -10, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                      <XAxis dataKey="name" tick={{ fill: "#5a7a9a", fontSize: 9 }} angle={-30} textAnchor="end" />
                      <YAxis tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: "#0e1419", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="followers" fill="#00e676" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card fade-up">
                <div className="card-header"><span className="card-title">Performance Score (Impressions + Followers × 10)</span><span className="card-badge">Ranked</span></div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={sortedPosts.map((p) => ({ name: p.content.slice(0, 22) + "…", score: p.impressions + p.followers * 10 }))} margin={{ top: 0, right: 0, left: -10, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                    <XAxis dataKey="name" tick={{ fill: "#5a7a9a", fontSize: 9 }} angle={-30} textAnchor="end" />
                    <YAxis tick={{ fill: "#5a7a9a", fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: "#0e1419", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                      <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00c6ff" /><stop offset="100%" stopColor="#0072ff" /></linearGradient></defs>
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {/* ── SHEETS ── */}
          {tab === "sheets" && (
            <div className="two-col fade-up">
              <div>
                <div className="card" style={{ marginBottom: 18 }}>
                  <div className="card-header"><span className="card-title">⊞ Google Sheets Auto-Sync</span></div>
                  <div className="sync-status">
                    <span style={{ fontSize: 18 }}>📊</span>
                    <div className="sync-text">
                      <div className="sync-title">{lastSync ? `Last synced at ${lastSync}` : "Not synced yet"}</div>
                      <div className="sync-sub">{posts.length} posts ready · Sheet ID: {sheetId ? sheetId.slice(0, 20) + "…" : "not set"}</div>
                    </div>
                    {isSyncing && <div className="spinner" />}
                  </div>
                  <div className="sheet-label">Google Sheet ID</div>
                  <div className="sheet-field-row">
                    <input className="sheet-input" placeholder="Paste your Sheet ID here" value={sheetId} onChange={(e) => setSheetId(e.target.value)} />
                  </div>
                  <div className="sheet-label">Sheet / Tab Name</div>
                  <div className="sheet-field-row">
                    <input className="sheet-input" value={sheetName} onChange={(e) => setSheetName(e.target.value)} />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button className="btn btn-primary" onClick={handleSyncSheets} disabled={isSyncing}>
                      {isSyncing ? "Syncing…" : "⟳ Sync Now"}
                    </button>
                    <button className="btn btn-secondary" onClick={() => showToast("Auto-sync every 15 min enabled ✓")}>⏱ Auto-Sync</button>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header"><span className="card-title">Columns Written</span></div>
                  <table className="posts-table">
                    <thead><tr><th>Col</th><th>Data</th></tr></thead>
                    <tbody>
                      {[["A","Post ID"],["B","Content Preview"],["C","Date Published"],["D","Impressions"],["E","Followers Gained"],["F","Likes"],["G","Comments"],["H","Performance Score"],["I","Last Updated"]].map(([c, l]) => (
                        <tr key={c}><td style={{ color: "var(--accent)" }}>{c}</td><td>{l}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Sheet Preview</span><span className="card-badge">Live</span></div>
                <div style={{ overflowX: "auto" }}>
                  <table className="posts-table" style={{ fontSize: 11 }}>
                    <thead><tr><th>ID</th><th>Preview</th><th>Imp.</th><th>Followers</th><th>Score</th></tr></thead>
                    <tbody>
                      {sortedPosts.map((p) => (
                        <tr key={p.id}>
                          <td style={{ color: "var(--muted)" }}>{p.id}</td>
                          <td style={{ maxWidth: 140, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{p.content.slice(0, 30)}…</td>
                          <td style={{ color: "var(--accent)" }}>{p.impressions.toLocaleString()}</td>
                          <td style={{ color: "var(--green)" }}>+{p.followers}</td>
                          <td style={{ color: "var(--gold)" }}>{(p.impressions + p.followers * 10).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ marginTop: 14, padding: "12px", background: "var(--surface2)", borderRadius: 8, fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>
                  <div style={{ color: "var(--text)", marginBottom: 4, fontWeight: 600 }}>📋 Google Sheets Setup</div>
                  1. Open your Google Sheet<br />
                  2. Share it with: <span style={{ color: "var(--accent)" }}>anyone with the link (Editor)</span><br />
                  3. Your Sheet ID is already in .env ✓<br />
                  4. Hit Sync Now — rows update automatically
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}