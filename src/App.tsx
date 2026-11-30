/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {APIProvider} from '@vis.gl/react-google-maps';
import {useEffect, useState} from 'react';
import {CebuCourtsExplorer} from './components/CebuCourtsExplorer';
import {CoachesView} from './components/CoachesView';
import {LoveExploreView} from './components/LoveExploreView';
import {MyHubView} from './components/MyHubView';
import {Navbar} from './components/Navbar';
import {PlayersAndGamesView} from './components/PlayersAndGamesView';
import {useLoveCourtStore} from './hooks/useLoveCourtStore';
import {AppSection} from './types/lovecourt';

const MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  (typeof __GMP_FALLBACK_KEY__ !== 'undefined' ? __GMP_FALLBACK_KEY__ : '');

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('courts');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const store = useLoveCourtStore();

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const handleBookNowClick = () => {
    setActiveSection('courts');
    setTimeout(() => {
      document.getElementById('court-finder')?.scrollIntoView({behavior: 'smooth'});
    }, 60);
  };

  const mainContent = (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#14261C]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onBookNowClick={handleBookNowClick}
      />

      <main className="flex-1">
        {activeSection === 'courts' && (
          <CebuCourtsExplorer
            hasMapsKey={Boolean(MAPS_API_KEY)}
            bookings={store.bookings}
            players={store.players}
            friendIds={store.friendIds}
            matchedIds={store.matchedIds}
            onCreateBooking={store.createBooking}
            onNavigateToExplore={() => setActiveSection('explore')}
          />
        )}

        {activeSection === 'explore' && (
          <LoveExploreView
            players={store.players}
            swipedLeftIds={store.swipedLeftIds}
            swipedRightIds={store.swipedRightIds}
            matchedIds={store.matchedIds}
            onSwipe={store.swipePlayer}
            onResetDeck={store.resetExploreDeck}
            onSendPlayRequest={store.sendPlayRequest}
            onBookCourtWithMatch={handleBookNowClick}
          />
        )}

        {activeSection === 'players' && (
          <PlayersAndGamesView
            players={store.players}
            friendIds={store.friendIds}
            sharedGames={store.sharedGames}
            onToggleFriend={store.toggleFriend}
            onGiveKudos={store.giveKudos}
            onSendPlayRequest={store.sendPlayRequest}
            onShareGame={store.shareGame}
            onToggleJoinSharedGame={store.toggleJoinSharedGame}
            onToggleKudosSharedGame={store.toggleKudosSharedGame}
          />
        )}

        {activeSection === 'coaches' && (
          <CoachesView
            coaches={store.coaches}
            onBookCoaching={store.bookCoachingSession}
          />
        )}

        {activeSection === 'hub' && (
          <MyHubView
            bookings={store.bookings}
            playRequests={store.playRequests}
            coachingSessions={store.coachingSessions}
            players={store.players}
            friendIds={store.friendIds}
            matchedIds={store.matchedIds}
            onCancelBooking={store.cancelBooking}
            onRespondPlayRequest={store.respondToPlayRequest}
            onGoToCourts={handleBookNowClick}
          />
        )}
      </main>

      <footer className="border-t border-[#E2DDD0] bg-[#FAF7F0] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4A5D52]">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-[#14261C]">Love Court</p>
            <p>Tennis court booking, Love Explore matchmaking, and coaching across Cebu, Philippines.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveSection('courts')}
              className="hover:text-[#14261C] cursor-pointer"
            >
              Courts
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('explore')}
              className="hover:text-[#14261C] cursor-pointer"
            >
              Love Explore
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('players')}
              className="hover:text-[#14261C] cursor-pointer"
            >
              Rankings &amp; Kudos
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('coaches')}
              className="hover:text-[#14261C] cursor-pointer"
            >
              Coaches
            </button>
          </div>
        </div>
      </footer>
    </div>
  );

  if (!MAPS_API_KEY) {
    return mainContent;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      language="en"
      region="PH"
      libraries={['places', 'marker']}
    >
      {mainContent}
    </APIProvider>
  );
}
