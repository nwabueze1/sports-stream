import { useState, useEffect } from "react";
import {
  getChannels, createChannel, deleteChannel,
  getRestreams, startRestream, stopRestream, restartRestream,
  login, verifyToken,
  type Channel, type Restream,
} from "@/lib/api";
import { LiveIndicator } from "@/components/stream/LiveIndicator";
import { Copy, Check, Trash2, Play, Square, RefreshCw, LogIn, Plus } from "lucide-react";

export function Dashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [restreams, setRestreams] = useState<Restream[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // New channel form
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelCategory, setNewChannelCategory] = useState("football");
  const [newChannelSourceType, setNewChannelSourceType] = useState<"obs" | "iptv" | "url">("obs");

  // New restream form
  const [restreamUrl, setRestreamUrl] = useState("");
  const [restreamChannelSlug, setRestreamChannelSlug] = useState("");
  const [restreamChannelName, setRestreamChannelName] = useState("");

  // Check existing auth
  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      verifyToken().then(() => setAuthenticated(true)).catch(() => {
        localStorage.removeItem("auth_token");
      });
    }
  }, []);

  // Load data when authenticated
  useEffect(() => {
    if (!authenticated) return;
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [authenticated]);

  async function loadData() {
    try {
      const [ch, rs] = await Promise.all([getChannels(), getRestreams()]);
      setChannels(ch);
      setRestreams(rs);
    } catch (err) {
      console.error("Failed to load data:", err);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    try {
      const { token } = await login(password);
      localStorage.setItem("auth_token", token);
      setAuthenticated(true);
      setPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    }
  }

  async function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    try {
      await createChannel({
        name: newChannelName,
        source_type: newChannelSourceType,
        category: newChannelCategory,
      });
      setNewChannelName("");
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create channel");
    }
  }

  async function handleDeleteChannel(slug: string) {
    if (!confirm(`Delete channel "${slug}"?`)) return;
    try {
      await deleteChannel(slug);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  async function handleStartRestream(e: React.FormEvent) {
    e.preventDefault();
    if (!restreamUrl.trim()) return;
    try {
      await startRestream({
        source_url: restreamUrl,
        channel_slug: restreamChannelSlug || undefined,
        channel_name: restreamChannelName || undefined,
      });
      setRestreamUrl("");
      setRestreamChannelSlug("");
      setRestreamChannelName("");
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to start restream");
    }
  }

  async function handleStopRestream(id: number) {
    try {
      await stopRestream(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to stop");
    }
  }

  async function handleRestartRestream(id: number) {
    try {
      await restartRestream(id);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to restart");
    }
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="max-w-sm mx-auto mt-20">
        <h1 className="text-xl font-bold mb-6 text-center">Admin Login</h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Admin password"
            className="w-full bg-surface-2 border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:border-accent"
          />
          {authError && <p className="text-live text-sm">{authError}</p>}
          <button type="submit" className="w-full bg-accent hover:bg-accent-hover text-white rounded-md px-3 py-2 text-sm font-medium flex items-center justify-center gap-2">
            <LogIn className="w-4 h-4" />
            Login
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-bold">Dashboard</h1>

      {/* Channels Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Channels</h2>

        {/* Add Channel Form */}
        <form onSubmit={handleCreateChannel} className="bg-surface-2 border border-border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-medium">Add Channel</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="Channel name"
              className="bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
            />
            <select
              value={newChannelCategory}
              onChange={(e) => setNewChannelCategory(e.target.value)}
              className="bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
            >
              <option value="football">Football</option>
              <option value="mma">MMA</option>
              <option value="news">News</option>
              <option value="entertainment">Entertainment</option>
              <option value="movies">Movies</option>
              <option value="kids">Kids</option>
              <option value="music">Music</option>
              <option value="documentary">Documentary</option>
              <option value="basketball">Basketball</option>
              <option value="tennis">Tennis</option>
              <option value="f1">Formula 1</option>
              <option value="other">Other</option>
            </select>
            <select
              value={newChannelSourceType}
              onChange={(e) => setNewChannelSourceType(e.target.value as "obs" | "iptv" | "url")}
              className="bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
            >
              <option value="obs">OBS (RTMP Push)</option>
              <option value="iptv">IPTV</option>
              <option value="url">Direct URL</option>
            </select>
          </div>
          <button type="submit" className="bg-accent hover:bg-accent-hover text-white rounded px-4 py-1.5 text-sm font-medium flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            Create Channel
          </button>
        </form>

        {/* Channel List */}
        <div className="space-y-2">
          {channels.map((ch) => (
            <div key={ch.id} className="bg-surface-2 border border-border rounded-lg px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{ch.name}</span>
                    {ch.is_live === 1 && <LiveIndicator />}
                    <span className="text-xs px-1.5 py-0.5 rounded bg-surface-3 text-text-muted capitalize">{ch.category}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <code className="text-xs text-text-muted">{ch.stream_key}</code>
                    <button onClick={() => copyKey(ch.stream_key)} className="text-text-muted hover:text-accent">
                      {copiedKey === ch.stream_key ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
              <button onClick={() => handleDeleteChannel(ch.slug)} className="text-text-muted hover:text-live p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {channels.length === 0 && (
            <p className="text-sm text-text-muted text-center py-4">No channels yet</p>
          )}
        </div>
      </section>

      {/* Restreams Section */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Restreams</h2>

        {/* Add Restream Form */}
        <form onSubmit={handleStartRestream} className="bg-surface-2 border border-border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-medium">Add Restream</h3>
          <div className="space-y-3">
            <input
              type="text"
              value={restreamUrl}
              onChange={(e) => setRestreamUrl(e.target.value)}
              placeholder="Source URL (IPTV, HTTP, RTMP, RTSP...)"
              className="w-full bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={restreamChannelSlug}
                onChange={(e) => setRestreamChannelSlug(e.target.value)}
                className="bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
              >
                <option value="">Create new channel</option>
                {channels.map((ch) => (
                  <option key={ch.slug} value={ch.slug}>{ch.name}</option>
                ))}
              </select>
              {!restreamChannelSlug && (
                <input
                  type="text"
                  value={restreamChannelName}
                  onChange={(e) => setRestreamChannelName(e.target.value)}
                  placeholder="New channel name (optional)"
                  className="bg-surface-3 border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent"
                />
              )}
            </div>
          </div>
          <button type="submit" className="bg-accent hover:bg-accent-hover text-white rounded px-4 py-1.5 text-sm font-medium flex items-center gap-1.5">
            <Play className="w-4 h-4" />
            Start Restream
          </button>
        </form>

        {/* Restream List */}
        <div className="space-y-2">
          {restreams.map((rs) => (
            <div key={rs.id} className="bg-surface-2 border border-border rounded-lg px-4 py-3 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{(rs as Restream & { channel_name?: string }).channel_name || `Channel #${rs.channel_id}`}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${
                    rs.status === "running" ? "bg-accent/20 text-accent" :
                    rs.status === "error" ? "bg-live/20 text-live" :
                    "bg-surface-3 text-text-muted"
                  }`}>
                    {rs.status}
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-0.5 truncate max-w-md">{rs.source_url}</p>
                {rs.error_message && (
                  <p className="text-xs text-live mt-0.5">{rs.error_message}</p>
                )}
              </div>
              <div className="flex items-center gap-1">
                {rs.status === "running" ? (
                  <button onClick={() => handleStopRestream(rs.id)} className="p-1.5 text-text-muted hover:text-live" title="Stop">
                    <Square className="w-4 h-4" />
                  </button>
                ) : (
                  <button onClick={() => handleRestartRestream(rs.id)} className="p-1.5 text-text-muted hover:text-accent" title="Restart">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {restreams.length === 0 && (
            <p className="text-sm text-text-muted text-center py-4">No restreams configured</p>
          )}
        </div>
      </section>

      {/* OBS Setup Guide */}
      <section className="bg-surface-2 border border-border rounded-lg p-4 space-y-2">
        <h2 className="text-lg font-semibold">OBS Setup Guide</h2>
        <ol className="text-sm text-text-muted space-y-1 list-decimal list-inside">
          <li>Create a channel above and copy its stream key</li>
          <li>Open OBS Settings &rarr; Stream</li>
          <li>Set Service to <strong className="text-text">Custom</strong></li>
          <li>Set Server to <code className="bg-surface-3 px-1 rounded text-text">rtmp://localhost:1935</code></li>
          <li>Paste the stream key</li>
          <li>Click "Start Streaming" in OBS</li>
        </ol>
      </section>
    </div>
  );
}
