import {Menu, X} from 'lucide-react';
import {useState} from 'react';
import {AppSection} from '../types/lovecourt';

interface NavbarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onBookNowClick: () => void;
}

const NAV_ITEMS: {id: AppSection; label: string}[] = [
  {id: 'courts', label: 'Courts'},
  {id: 'explore', label: 'Love Explore'},
  {id: 'players', label: 'Players'},
  {id: 'coaches', label: 'Coaches'},
  {id: 'hub', label: 'My Hub'},
];

export function Navbar({activeSection, onNavigate, onBookNowClick}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (section: AppSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F0]/95 backdrop-blur-sm border-b border-[#E2DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#courts"
          onClick={(e) => {
            e.preventDefault();
            handleNav('courts');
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
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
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

        {/* Zone 3: Single primary CTA + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookNowClick}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#FAF7F0] bg-[#1B5E3F] hover:bg-[#144830] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1B5E3F]"
          >
            Book a Court
          </button>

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
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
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
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onBookNowClick();
            }}
            className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-[#FAF7F0] bg-[#1B5E3F] hover:bg-[#144830] rounded-lg transition-colors cursor-pointer"
          >
            Book a Court
          </button>
        </div>
      )}
    </header>
  );
}
