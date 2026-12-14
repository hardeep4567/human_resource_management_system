import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, Navigate, Routes, Route } from 'react-router-dom';
import { Bell, BriefcaseBusiness, CalendarDays, Check, CheckCheck, ChevronDown, CircleHelp, Clock3, Ellipsis, LayoutDashboard, Menu, MessageSquare, Moon, Search, Settings, Sparkles, Sun, Users, Wallet, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink } from '../components/WorkspaceUI';
import { initials } from '../utils/format';
import ProfileAvatar from '../components/ProfileAvatar';
import { errMsg, toArray } from '../utils/hrms';
import * as api from '../services/api';
import BrandMark from '../components/BrandMark';
import ProfileMenu from '../components/ProfileMenu';
import { logout } from '../store/authSlice';
import Dashboard from '../pages/DashboardPage';
import EmployeesPage from '../pages/EmployeesPage';
import DepartmentsPage from '../pages/DepartmentsPage';
import AttendancePage from '../pages/AttendancePage';
import LeavePage from '../pages/LeavePage';
import PayrollPage from '../pages/PayrollPage';
import AnnouncementsPage from '../pages/AnnouncementsPage';
import ProfilePage from '../pages/ProfilePage';
import AdminSettingsPage from '../pages/AdminSettingsPage';

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'employees', label: 'People', icon: Users },
  { id: 'departments', label: 'Departments', icon: BriefcaseBusiness },
  { id: 'attendance', label: 'Attendance', icon: Clock3 },
  { id: 'leave', label: 'Time off', icon: CalendarDays },
  { id: 'payroll', label: 'Payroll', icon: Wallet },
  { id: 'announcements', label: 'Announcements', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
];

const titleMap = Object.fromEntries(navItems.map((item) => [item.id, item.label]));

export default function WorkspaceLayout() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const loc = useLocation(); const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false); const [search, setSearch] = useState(''); const [notice, setNotice] = useState(''); const [noticeOpen, setNoticeOpen] = useState(false); const [profileMenu, setProfileMenu] = useState(null);
  const [workspaceName, setWorkspaceName] = useState('Northstar Studio');
  const [notifications, setNotifications] = useState([]); const [notificationsLoading, setNotificationsLoading] = useState(true); const [notificationsError, setNotificationsError] = useState(''); const [lastReadAt, setLastReadAt] = useState(0);
  const [theme, setTheme] = useState(() => localStorage.getItem('lumina-theme') === 'light' ? 'light' : 'dark');
  const sidebarProfileMenuRef = useRef(null); const topProfileMenuRef = useRef(null);
  const notificationReadKey = `lumina:announcement-notifications:last-read:${user?._id || user?.id || user?.email || 'workspace'}`;
  const active = loc.pathname.split('/')[1] || 'overview';
  const userName = user?.name || 'Team member'; const isAdmin = /admin|hr|human/.test(user?.role || '');
  useEffect(() => { setMobileOpen(false); }, [loc.pathname]);
  useEffect(() => { setProfileMenu(null); }, [loc.pathname]);
  useEffect(() => {
    if (!profileMenu) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!sidebarProfileMenuRef.current?.contains(event.target) && !topProfileMenuRef.current?.contains(event.target)) setProfileMenu(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setProfileMenu(null);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [profileMenu]);
  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError('');
    try {
      const result = await api.getAnnouncements();
      setNotifications(toArray(result));
    } catch (error) {
      setNotificationsError(errMsg(error));
    } finally {
      setNotificationsLoading(false);
    }
  }, []);
  useEffect(() => {
    setLastReadAt(Number(localStorage.getItem(notificationReadKey)) || 0);
    loadNotifications();
  }, [loadNotifications, notificationReadKey]);
  useEffect(() => {
    let active = true;
    api.getWorkspaceSettings()
      .then((result) => {
        if (!result?.data?.workspaceName) throw new Error('The server did not return workspace settings.');
        if (active) setWorkspaceName(result.data.workspaceName);
      })
      .catch((error) => {
        if (active) setNotice(`Workspace settings could not be loaded: ${errMsg(error)}`);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const refreshOnFocus = () => loadNotifications();
    const interval = window.setInterval(loadNotifications, 60000);
    window.addEventListener('focus', refreshOnFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshOnFocus);
    };
  }, [loadNotifications]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 3800); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lumina-theme', theme);
  }, [theme]);
  const content = useMemo(() => ({ search, notify: setNotice, workspaceName }), [search, workspaceName]);
  const openProfile = () => { setProfileMenu(null); navigate('/my-profile'); };
  const logOut = () => { setProfileMenu(null); dispatch(logout()); navigate('/login', { replace: true }); };
  const toggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark');
  const unreadNotifications = notifications.filter((item) => new Date(item.createdAt || item.created_at || 0).getTime() > lastReadAt);
  const toggleNotifications = () => {
    const opening = !noticeOpen;
    setNoticeOpen(opening);
    if (opening) {
      const readAt = Date.now();
      localStorage.setItem(notificationReadKey, String(readAt));
      setLastReadAt(readAt);
      loadNotifications();
    }
  };
  return <div className="app-shell">
    {mobileOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={() => setMobileOpen(false)}/>}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><BrandMark/><span>LUMINA</span><button className="mobile-close icon-button" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE <ChevronDown size={13}/></div><div className="company-switch"><div className="company-avatar">{initials(workspaceName)}</div><div><strong>{workspaceName}</strong><small>People workspace</small></div><Ellipsis size={17}/></div>
      <div className="nav-section-label">MENU</div><nav className="main-nav">{navItems.filter((it) => (!it.adminOnly || user?.role === 'admin') && (isAdmin || !['employees', 'departments', 'payroll'].includes(it.id))).map(({ id, label, icon: Icon }) => <NavLink key={id} id={id} label={label} icon={Icon} active={active}/>)}</nav>
      <div className="nav-section-label tools-label">YOUR SPACE</div><nav className="main-nav"><NavLink id="my-profile" label="My profile" icon={Users} active={active}/><button className="nav-link" onClick={() => setNotice('Help center is coming soon.')}><CircleHelp size={18}/><span>Help center</span><span className="nav-badge">?</span></button></nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><strong>Make work flow</strong><p>Explore smarter people operations.</p><button onClick={() => setNotice('You are already using Lumina. More tools are on the way.')}>Explore Lumina <span>↗</span></button></div><div className="profile-row relative" ref={sidebarProfileMenuRef}>
        <button type="button" className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-transparent px-1 py-1 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300" aria-haspopup="menu" aria-expanded={profileMenu === 'sidebar'} aria-label={`Open profile menu for ${userName}`} onClick={() => setProfileMenu((current) => current === 'sidebar' ? null : 'sidebar')}>
          <ProfileAvatar className="avatar avatar-user" name={userName} photoUrl={user?.photoUrl}/><span className="profile-info"><strong>{userName}</strong><small>{user?.email || 'Workspace member'}</small></span><ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform ${profileMenu === 'sidebar' ? 'rotate-180' : ''}`}/>
        </button>
        {profileMenu === 'sidebar' && <div className="profile-popover absolute bottom-full left-0 z-30 mb-3 w-full rounded-xl border border-white/10 p-3 shadow-xl"><ProfileMenu userName={userName} email={user?.email} photoUrl={user?.photoUrl} onViewProfile={openProfile} onSignOut={logOut}/></div>}
      </div></div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={21}/></button>
        <div className="crumbs"><span>Workspace</span><span className="crumb-divider">/</span><strong>{titleMap[active] || (active === 'my-profile' ? 'My profile' : 'Overview')}</strong></div>
        <div className="top-actions">
          <label className="search-box"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search anything…"/><kbd>⌘ K</kbd></label>
          <button type="button" className="icon-button top-icon" aria-label={unreadNotifications.length ? `Notifications, ${unreadNotifications.length} unread` : 'Notifications'} aria-haspopup="dialog" aria-expanded={noticeOpen} onClick={toggleNotifications}>
            <Bell size={18}/>{unreadNotifications.length > 0 && <span className="notification-count">{unreadNotifications.length > 99 ? '99+' : unreadNotifications.length}</span>}
          </button>
          <button type="button" className="icon-button top-icon" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={theme === 'light'} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>
          <div className="relative" ref={topProfileMenuRef}>
            <button type="button" className="top-avatar" aria-label={`Open profile menu for ${userName}`} aria-haspopup="menu" aria-expanded={profileMenu === 'top'} onClick={() => setProfileMenu((current) => current === 'top' ? null : 'top')}>{user?.photoUrl ? <img src={user.photoUrl} alt=""/> : initials(userName)}</button>
            {profileMenu === 'top' && <div className="profile-popover absolute right-0 top-full z-30 mt-3 w-64 rounded-xl border border-white/10 p-3 shadow-xl"><ProfileMenu userName={userName} email={user?.email} photoUrl={user?.photoUrl} onViewProfile={openProfile} onSignOut={logOut}/></div>}
          </div>
        </div>
        {noticeOpen && <div className="notification-popover" role="dialog" aria-label="Notifications">
          <strong>Notifications</strong>
          {notificationsLoading
            ? <p>Loading notifications…</p>
            : notificationsError
              ? <p className="notification-error">{notificationsError}</p>
              : notifications.length
                ? <div className="notification-list">{notifications.slice(0, 5).map((item) => <button
                  type="button"
                  className="notification-item"
                  key={item._id || item.id || item.createdAt}
                  onClick={() => { setNoticeOpen(false); navigate('/announcements'); }}
                >
                  <strong>{item.title || 'Team announcement'}</strong>
                  <span>{item.content || item.message || 'A new update has been shared with your team.'}</span>
                  <small>{item.createdAt || item.created_at ? new Date(item.createdAt || item.created_at).toLocaleString() : 'Just now'}</small>
                </button>)}</div>
                : <p><CheckCheck size={15}/> You are all caught up.</p>}
          <button type="button" onClick={() => setNoticeOpen(false)}>Dismiss</button>
        </div>}
      </header>
      <div className="page-wrap"><Routes><Route path="/" element={<Dashboard user={user} isAdmin={isAdmin} ctx={content}/>} /><Route path="/overview" element={<Dashboard user={user} isAdmin={isAdmin} ctx={content}/>} /><Route path="/employees" element={isAdmin ? <EmployeesPage ctx={content} canSetSalary={user?.role === 'admin'} canManageEmployees={user?.role === 'admin'}/> : <Navigate to="/" replace/>} /><Route path="/departments" element={isAdmin ? <DepartmentsPage ctx={content}/> : <Navigate to="/" replace/>} /><Route path="/attendance" element={<AttendancePage ctx={content}/>} /><Route path="/leave" element={<LeavePage isAdmin={isAdmin} ctx={content}/>} /><Route path="/payroll" element={isAdmin ? <PayrollPage ctx={content}/> : <Navigate to="/" replace/>} /><Route path="/announcements" element={<AnnouncementsPage isAdmin={isAdmin} ctx={content}/>} /><Route path="/settings" element={user?.role === 'admin' ? <AdminSettingsPage ctx={content} onSettingsSaved={setWorkspaceName}/> : <Navigate to="/" replace/>} /><Route path="/my-profile" element={<ProfilePage user={user} ctx={content} workspaceName={workspaceName}/>} /><Route path="*" element={<Dashboard user={user} isAdmin={isAdmin} ctx={content}/>} /></Routes></div>
      <footer className="app-footer"><span>© 2025 Lumina People Workspace</span><span><span className="status-dot"/> All systems operational</span></footer>
    </main>{notice && <div className="toast"><Check size={17}/>{notice}<button aria-label="Dismiss" onClick={() => setNotice('')}><X size={15}/></button></div>}
  </div>;
}
