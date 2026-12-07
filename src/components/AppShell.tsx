import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UserPen,
  Sparkles,
  Award,
  Image as ImageIcon,
  Music,
  LayoutGrid,
  FileStack,
  FolderOpen,
  BarChart3,
  Settings,
  Shield,
  Menu,
  Search,
  Bell,
  LogOut,
  ExternalLink,
  UserRound,
  Check,
} from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { Modal } from "./Modal";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";

const NAV = [
  {
    title: "Workspace",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/dashboard/editor", label: "Profile Editor", icon: UserPen },
      { to: "/dashboard/decorations", label: "Avatar Decorations", icon: Sparkles },
      { to: "/dashboard/badges", label: "Badges", icon: Award },
      { to: "/dashboard/banners", label: "Banner Gallery", icon: ImageIcon },
      { to: "/dashboard/music", label: "Music Player", icon: Music },
      { to: "/dashboard/widgets", label: "Widgets", icon: LayoutGrid },
      { to: "/dashboard/templates", label: "Templates", icon: FileStack },
      { to: "/dashboard/images", label: "Image Host", icon: FolderOpen },
      { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

type Notification = { id: number; title: string; body: string; read: boolean; created_at: string };

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [query, setQuery] = useState("");
  const [searchFocus, setSearchFocus] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const allItems = useMemo(
    () => NAV.flatMap((g) => g.items).concat(user?.role === "admin" ? [{ to: "/admin", label: "Admin Dashboard", icon: Shield }] : []),
    [user?.role]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allItems.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 6);
  }, [query, allItems]);

  async function loadNotifications() {
    try {
      const data = await api<{ notifications: Notification[] }>("/notifications");
      setNotifications(data.notifications);
    } catch {
      /* silent */
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const unread = notifications.filter((n) => !n.read).length;

  async function openNotifications() {
    setNotifOpen(true);
    if (unread) {
      try {
        await api("/notifications/read", { method: "POST" });
        setNotifications((list) => list.map((n) => ({ ...n, read: true })));
      } catch {
        /* ignore */
      }
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchResults[0]) {
      navigate(searchResults[0].to);
      setQuery("");
      setSearchFocus(false);
    }
  }

  if (!user) return null;

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <Logo to="/dashboard" />
        {NAV.map((group) => (
          <div className="nav-group" key={group.title}>
            <div className="nav-title">{group.title}</div>
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end as boolean | undefined}
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon />
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="nav-group">
          <div className="nav-title">Community</div>
          <a className="nav-item" href={`/u/${user.username}`} target="_blank" rel="noreferrer">
            <UserRound /> My Public Profile <ExternalLink size={13} style={{ marginLeft: "auto", opacity: 0.6 }} />
          </a>
          {user.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} onClick={() => setSidebarOpen(false)}>
              <Shield /> Admin Dashboard
            </NavLink>
          )}
        </div>

        <div className="side-card">
          <strong>CENNA PROFILE</strong>
          Everything is free — decorations, badges, music, widgets.
          <div>
            <span className="free-tag">100% FREE</span>
          </div>
          <div style={{ marginTop: 8, fontSize: 11 }}>Customize • Connect • Share</div>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={17} />
          </button>
          <form className="search" onSubmit={submitSearch} style={{ position: "relative" }}>
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setTimeout(() => setSearchFocus(false), 150)}
              placeholder="Search anything…"
              aria-label="Search"
            />
            <kbd>Ctrl + K</kbd>
            {searchFocus && searchResults.length > 0 && (
              <div className="card" style={{ position: "absolute", top: 44, left: 0, right: 0, padding: 6, zIndex: 50 }}>
                {searchResults.map((r) => (
                  <button
                    key={r.to}
                    type="button"
                    className="nav-item"
                    style={{ width: "100%", border: 0, background: "transparent", textAlign: "left" }}
                    onMouseDown={() => {
                      navigate(r.to);
                      setQuery("");
                    }}
                  >
                    <r.icon /> {r.label}
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="topbar-actions">
            <button className="icon-btn" onClick={openNotifications} aria-label="Notifications">
              <Bell size={17} />
              {unread > 0 && <span className="dot">{unread > 9 ? "9+" : unread}</span>}
            </button>
            <div ref={menuRef} style={{ position: "relative" }}>
              <button className="user-chip" onClick={() => setMenuOpen((v) => !v)}>
                <Avatar src={user.avatarUrl} name={user.displayName} size="sm" />
                <span>@{user.username}</span>
              </button>
              {menuOpen && (
                <div className="card" style={{ position: "absolute", right: 0, top: 46, width: 210, padding: 6, zIndex: 60 }}>
                  <button className="nav-item" style={{ width: "100%", border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); navigate(`/u/${user.username}`); }}>
                    <UserRound /> View profile
                  </button>
                  <button className="nav-item" style={{ width: "100%", border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); navigate("/dashboard/settings"); }}>
                    <Settings /> Account settings
                  </button>
                  {user.role === "admin" && (
                    <button className="nav-item" style={{ width: "100%", border: 0, background: "transparent" }} onClick={() => { setMenuOpen(false); navigate("/admin"); }}>
                      <Shield /> Admin dashboard
                    </button>
                  )}
                  <button className="nav-item" style={{ width: "100%", border: 0, background: "transparent", color: "#fca5a5" }} onClick={handleLogout}>
                    <LogOut /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} CENNA PROFILE. All rights reserved.</span>
          <span className="row" style={{ gap: 14 }}>
            <span>100% Free</span>
            <span>Customize • Connect • Share</span>
          </span>
        </footer>
      </div>

      {notifOpen && (
        <Modal
          title="Notifications"
          onClose={() => setNotifOpen(false)}
          footer={
            <button className="btn btn-ghost" onClick={() => setNotifOpen(false)}>
              <Check size={15} /> Done
            </button>
          }
        >
          {notifications.length === 0 ? (
            <div className="empty">
              <Bell />
              <strong>No notifications yet</strong>
              <span>Platform news and admin messages will appear here.</span>
            </div>
          ) : (
            <div className="stack">
              {notifications.map((n) => (
                <div key={n.id} style={{ paddingBottom: 12, borderBottom: "1px solid var(--line-soft)" }}>
                  <div className="row between">
                    <strong style={{ fontSize: 13 }}>{n.title}</strong>
                    <span className="tiny muted">{timeAgo(n.created_at)}</span>
                  </div>
                  {n.body && <p className="small muted" style={{ marginTop: 4 }}>{n.body}</p>}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
