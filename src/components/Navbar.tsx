import {
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  User,
  X,
} from 'lucide-react';
import {useState} from 'react';
import {AppSection, AuthAccount} from '../types/lovecourt';

interface NavbarProps {
  activeSection: AppSection;
  currentUser: AuthAccount | null;
  pendingAdminCount: number;
  messageCount: number;
  onNavigate: (section: AppSection) => void;
  onOpenAuth: (tab?: 'login' | 'register', reason?: string) => void;
  onHoverGuestLockedNav: (section: AppSection | null) => void;
  onLogout: () => void;
}

const PRIMARY_NAV_ITEMS: {id: AppSection; label: string; guestOpen?: boolean}[] = [
  {id: 'courts', label: 'Courts', guestOpen: true},
  {id: 'explore', label: 'Love Explore'},
  {id: 'players', label: 'Players'},
  {id: 'coaches', label: 'Coaches'},
  {id: 'calendar', label: 'Calendar'},
];

export function Navbar({
  activeSection,
  currentUser,
  pendingAdminCount,
  messageCount,
  onNavigate,
  onOpenAuth,
  onHoverGuestLockedNav,
  onLogout,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleNav = (item: {id: AppSection; guestOpen?: boolean}) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onHoverGuestLockedNav(null);
    if (!currentUser && !item.guestOpen) {
      onOpenAuth(
        'login',
        'Want to try exploring a love match? Login or Create an Account to access Love Explore, Players, Coaches, and Calendars.'
      );
      return;
    }
    onNavigate(item.id);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#E2DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#courts"
          onClick={(e) => {
            e.preventDefault();
            onHoverGuestLockedNav(null);
            onNavigate('courts');
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#14261C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3F] rounded"
        >
          Love Court
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => {
                  if (!currentUser && !item.guestOpen) {
                    onHoverGuestLockedNav(item.id);
                  } else {
                    onHoverGuestLockedNav(null);
                  }
                }}
                onMouseLeave={() => {
                  if (!currentUser && !item.guestOpen) {
                    onHoverGuestLockedNav(null);
                  }
                }}
                onClick={() => handleNav(item)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3F] rounded ${
                  isActive
                    ? 'text-[#1B5E3F] font-semibold'
                    : 'text-[#4A5D52] hover:text-[#14261C]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#1B5E3F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth / Account Menu + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0 relative">
          {!currentUser ? (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#FAF7F0] bg-[#1B5E3F] hover:bg-[#144830] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login / Sign Up
            </button>
          ) : (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-xs font-semibold text-[#14261C] cursor-pointer whitespace-nowrap"
              >
                <span className="w-6 h-6 rounded-md bg-[#1B5E3F] text-[#FAF7F0] font-bold flex items-center justify-center text-[11px]">
                  {currentUser.initials}
                </span>
                <span>{currentUser.fullName.split(' ')[0]}</span>
                {(pendingAdminCount > 0 || messageCount > 0) && (
                  <span className="font-mono text-[11px] text-[#1D5B8C] tabular-nums">
                    ({pendingAdminCount + messageCount})
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 text-[#4A5D52]" />
              </button>

              {accountMenuOpen && (
                <div
                  onMouseLeave={() => setAccountMenuOpen(false)}
                  className="absolute right-0 mt-2 w-60 bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl shadow-lg py-2 z-50 text-xs"
                >
                  <div className="px-4 py-2 border-b border-[#E2DDD0] mb-1">
                    <p className="font-bold text-[#14261C] truncate">{currentUser.fullName}</p>
                    <p className="text-[#4A5D52] capitalize">
                      {currentUser.role.replace('_', ' ')}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('hub');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center justify-between text-[#14261C] font-medium cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutDashboard className="w-3.5 h-3.5 text-[#1B5E3F]" />
                      {currentUser.role === 'player' ? 'My Hub' : 'Dashboard & Requests'}
                    </span>
                    {pendingAdminCount > 0 && (
                      <span className="font-mono text-[#1D5B8C] font-bold">
                        {pendingAdminCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('messages');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center justify-between text-[#14261C] font-medium cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5 text-[#1D5B8C]" />
                      Messages
                    </span>
                    {messageCount > 0 && (
                      <span className="font-mono text-[#1D5B8C] font-bold">{messageCount}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('profile');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center gap-2 text-[#14261C] font-medium cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#1B5E3F]" />
                    Profile &amp; Edit Profile
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('register-court');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center gap-2 text-[#14261C] font-medium cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#1D5B8C]" />
                    Register Your Court
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center gap-2 text-[#14261C] font-medium cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#4A5D52]" />
                    Settings
                  </button>

                  <div className="border-t border-[#E2DDD0] mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-[#FAF7F0] flex items-center gap-2 text-red-700 font-medium cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E2DDD0] text-[#14261C] hover:bg-[#F3EFE4] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E2DDD0] bg-[#FAF7F0] px-4 py-4 space-y-2">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#1B5E3F]/10 text-[#1B5E3F] font-semibold'
                    : 'text-[#4A5D52] hover:bg-[#F3EFE4] hover:text-[#14261C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {currentUser ? (
            <div className="pt-2 border-t border-[#E2DDD0] space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('hub');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#14261C]"
              >
                {currentUser.role === 'player' ? 'My Hub' : 'Dashboard & Requests'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('messages');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#14261C]"
              >
                Messages ({messageCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('profile');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#14261C]"
              >
                Profile &amp; Edit Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('register-court');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#1D5B8C]"
              >
                Register Your Court
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('settings');
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#14261C]"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-red-700"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAuth('login');
              }}
              className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-[#FAF7F0] bg-[#1B5E3F] hover:bg-[#144830] rounded-lg transition-colors cursor-pointer"
            >
              Login / Create Account
            </button>
          )}
        </div>
      )}
    </header>
  );
}
