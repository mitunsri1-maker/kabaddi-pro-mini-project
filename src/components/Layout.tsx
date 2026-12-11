import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Menu,
  Radio,
  Search,
  Settings,
  Shield,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLeague } from '../context/LeagueContext';
import { formatRelativeTime } from '../utils/kabaddiFormatters';
import { TeamCrest } from './TeamCrest';
import { ToastContainer } from './ToastContainer';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/teams', label: 'Teams', icon: Shield },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/match-centre', label: 'Match Centre', icon: Radio },
  { to: '/fixtures', label: 'Fixtures', icon: Calendar },
  { to: '/standings', label: 'Standings', icon: Trophy },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/history', label: 'Match History', icon: Clock },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function useRouteMeta(pathname: string) {
  const { teams, players } = useLeague();

  return useMemo(() => {
    if (pathname === '/') {
      return { title: 'League Overview', crumbs: ['League', 'Overview'] };
    }
    if (pathname === '/teams') {
      return { title: 'Teams', crumbs: ['League', 'Teams'] };
    }
    if (pathname.startsWith('/teams/')) {
      const id = pathname.replace('/teams/', '');
      const team = teams.find((t) => t.id === id);
      return {
        title: team ? team.name : 'Team Profile',
        crumbs: ['League', 'Teams', team ? team.shortCode : 'Details'],
      };
    }
    if (pathname === '/players') {
      return { title: 'Players', crumbs: ['League', 'Players'] };
    }
    if (pathname.startsWith('/players/')) {
      const id = pathname.replace('/players/', '');
      const player = players.find((p) => p.id === id);
      return {
        title: player ? player.name : 'Player Profile',
        crumbs: ['League', 'Players', player ? `#${player.jerseyNumber}` : 'Profile'],
      };
    }
    if (pathname === '/match-centre') {
      return { title: 'Live Match Centre', crumbs: ['Operations', 'Match Centre'] };
    }
    if (pathname === '/fixtures') {
      return { title: 'Fixtures & Schedule', crumbs: ['Operations', 'Fixtures'] };
    }
    if (pathname === '/standings') {
      return { title: 'League Standings', crumbs: ['Competition', 'Standings'] };
    }
    if (pathname === '/analytics') {
      return { title: 'League Analytics', crumbs: ['Intelligence', 'Analytics'] };
    }
    if (pathname === '/history') {
      return { title: 'Match History', crumbs: ['Operations', 'Match History'] };
    }
    if (pathname === '/settings') {
      return { title: 'League Settings', crumbs: ['Administration', 'Settings'] };
    }
    return { title: 'Kabaddi Pro', crumbs: ['League'] };
  }, [pathname, teams, players]);
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    seasons,
    activeSeasonId,
    setActiveSeasonId,
    teams,
    players,
    matches,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    markNotificationRead,
  } = useLeague();

  const routeMeta = useRouteMeta(location.pathname);
  const liveCount = useMemo(() => matches.filter((m) => m.status === 'LIVE').length, [matches]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { teams: [], players: [] };
    return {
      teams: teams
        .filter((t) => t.name.toLowerCase().includes(q) || t.city.toLowerCase().includes(q) || t.shortCode.toLowerCase().includes(q))
        .slice(0, 4),
      players: players
        .filter((p) => p.name.toLowerCase().includes(q) || p.position.toLowerCase().includes(q))
        .slice(0, 5),
    };
  }, [searchQuery, teams, players]);

  const hasSearchResults = searchResults.teams.length > 0 || searchResults.players.length > 0;

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#101720] border-r border-white/[0.07]">
      {/* Brand Lockup */}
      <div className="px-5 py-5 border-b border-white/[0.07]">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#FF7A1A] flex items-center justify-center text-[#0B0F14] shrink-0 shadow-sm">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2L20 6V12.5C20 17.5 16.5 21 12 22.5C7.5 21 4 17.5 4 12.5V6L12 2Z" />
              <path d="M8.5 12H15.5M12 8.5V15.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="min-w-0">
            <span className="block font-scoreboard text-xl font-extrabold tracking-wider text-[#F8FAFC] leading-none">
              KABADDI <span className="text-[#FF7A1A]">PRO</span>
            </span>
            <span className="block text-[10px] tracking-[0.08em] text-[#94A3B8] mt-1 truncate">
              ONE LEAGUE. EVERY RAID.
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FF7A1A]/15 text-[#FF7A1A]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF7A1A]' : 'text-[#94A3B8]'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.to === '/match-centre' && liveCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#22C55E] tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" aria-hidden="true" />
                      LIVE
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Season Quick Summary */}
      <div className="p-4 border-t border-white/[0.07]">
        <div className="rounded-xl bg-[#151E29] border border-white/[0.06] p-3.5">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>League Operations</span>
            <Activity className="w-3.5 h-3.5 text-[#FF7A1A]" />
          </div>
          <p className="text-sm font-semibold text-[#F8FAFC] mt-1 tabular-nums">
            {teams.length} Teams · {players.length} Athletes
          </p>
          <Link
            to="/match-centre"
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623] transition-colors"
          >
            <span>Open Match Console</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#0B0F14] text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[82vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-3 z-20 p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#0B0F14]/95 backdrop-blur-md border-b border-white/[0.07] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile Trigger + Title & Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#94A3B8]">
                {routeMeta.crumbs.map((crumb, idx) => (
                  <React.Fragment key={`${crumb}-${idx}`}>
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-[#64748B]" />}
                    <span className={idx === routeMeta.crumbs.length - 1 ? 'text-[#F8FAFC] font-medium' : ''}>
                      {crumb}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-[#F8FAFC] truncate leading-tight">
                {routeMeta.title}
              </h1>
            </div>
          </div>

          {/* Right: Season Selector, Search, Notifications, Admin Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Season Selector */}
            <div className="relative hidden md:block">
              <select
                value={activeSeasonId}
                onChange={(e) => setActiveSeasonId(e.target.value)}
                aria-label="Select league season"
                className="appearance-none bg-[#151E29] border border-white/[0.09] hover:border-white/20 text-xs font-medium text-[#F8FAFC] rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#FF7A1A] cursor-pointer"
              >
                {seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Global Quick Search */}
            <div className="relative hidden sm:block" ref={searchRef}>
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search teams, players..."
                aria-label="Search teams and players"
                className="w-48 lg:w-64 bg-[#151E29] border border-white/[0.09] focus:border-[#FF7A1A] rounded-lg pl-9 pr-3 py-1.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none transition-colors"
              />
              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#151E29] border border-white/10 shadow-2xl overflow-hidden z-40">
                  {!hasSearchResults ? (
                    <div className="p-4 text-xs text-[#94A3B8] text-center">
                      No matching teams or players found.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                      {searchResults.teams.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-medium text-[#94A3B8]">Teams</div>
                          {searchResults.teams.map((team) => (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                                navigate(`/teams/${team.id}`);
                              }}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.05] text-left transition-colors"
                            >
                              <TeamCrest
                                shortCode={team.shortCode}
                                primaryColor={team.primaryColor}
                                secondaryColor={team.secondaryColor}
                                size="xs"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-[#F8FAFC] truncate">{team.name}</p>
                                <p className="text-xs text-[#94A3B8] truncate">{team.city}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.players.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-medium text-[#94A3B8]">Players</div>
                          {searchResults.players.map((player) => {
                            const team = teams.find((t) => t.id === player.teamId);
                            return (
                              <button
                                key={player.id}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  setSearchQuery('');
                                  navigate(`/players/${player.id}`);
                                }}
                                className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.05] text-left transition-colors"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-[#F8FAFC] truncate">
                                    #{player.jerseyNumber} {player.name}
                                  </p>
                                  <p className="text-xs text-[#94A3B8] truncate">
                                    {player.position} · {team?.shortCode ?? 'FA'}
                                  </p>
                                </div>
                                <span className="text-xs font-mono text-[#FF7A1A] tabular-nums shrink-0">
                                  {player.raidPoints + player.tacklePoints} pts
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-lg bg-[#151E29] border border-white/[0.09] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/20 transition-colors"
                aria-label={`Notifications (${unreadNotificationCount} unread)`}
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7A1A] text-[10px] font-bold text-[#0B0F14] flex items-center justify-center tabular-nums">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-[#151E29] border border-white/10 shadow-2xl overflow-hidden z-40">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-[#101720]">
                    <span className="text-sm font-semibold text-[#F8FAFC]">League Alerts</span>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-[#FF7A1A] hover:text-[#F5A623] transition-colors"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#94A3B8]">
                        No notifications right now.
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-white/[0.04] transition-colors ${
                            !n.read ? 'bg-[#FF7A1A]/[0.04]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#F8FAFC]">{n.title}</span>
                            <span className="text-[11px] text-[#64748B] tabular-nums shrink-0">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Administrator Profile */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-lg bg-[#151E29] border border-white/[0.09] hover:border-white/20 transition-colors"
                aria-label="Administrator profile menu"
              >
                {!avatarFailed ? (
                  <img
                    src="/src/assets/images/admin_director_1796973195075.jpg"
                    alt="League Administrator"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-7 h-7 rounded-lg object-cover border border-white/15"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-[#FF7A1A] text-[#0B0F14] font-bold text-xs flex items-center justify-center">
                    AD
                  </div>
                )}
                <div className="hidden xl:block text-left">
                  <span className="block text-xs font-semibold text-[#F8FAFC] leading-none">
                    League Admin
                  </span>
                  <span className="block text-[10px] text-[#94A3B8] mt-0.5 leading-none">
                    Commissioner
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#151E29] border border-white/10 shadow-2xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-white/[0.08] bg-[#101720]">
                    <p className="text-sm font-semibold text-[#F8FAFC]">League Administrator</p>
                    <p className="text-xs text-[#94A3B8]">Operations Command</p>
                  </div>
                  <div className="p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/match-centre');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-white/[0.05] rounded-lg transition-colors"
                    >
                      Live Match Centre
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-white/[0.05] rounded-lg transition-colors"
                    >
                      League Settings & Data
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      <ToastContainer />
    </div>
  );
};
