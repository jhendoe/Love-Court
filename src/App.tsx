/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {APIProvider} from '@vis.gl/react-google-maps';
import {AlertCircle, Heart, Loader2, Lock, RefreshCw} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {AuthView} from './components/AuthView';
import {CebuCourtsExplorer} from './components/CebuCourtsExplorer';
import {CoachesView} from './components/CoachesView';
import {CourtCalendarView} from './components/CourtCalendarView';
import {LoveExploreView} from './components/LoveExploreView';
import {ActiveThreadTarget, MessagesView} from './components/MessagesView';
import {MyHubView} from './components/MyHubView';
import {Navbar} from './components/Navbar';
import {NotFoundView} from './components/NotFoundView';
import {PlayersAndGamesView} from './components/PlayersAndGamesView';
import {ProfileSettingsView} from './components/ProfileSettingsView';
import {RegisterCourtView} from './components/RegisterCourtView';
import {useLoveCourtStore} from './hooks/useLoveCourtStore';
import {initGoogleCalendarAuth} from './lib/googleCalendar';
import {parseSectionFromPath, pushSectionUrl} from './lib/router';
import {AppSection, AuthAccount, CoachProfile, CourtPlace, PlayerProfile} from './types/lovecourt';

const MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  (typeof __GMP_FALLBACK_KEY__ !== 'undefined' ? __GMP_FALLBACK_KEY__ : '');

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>(() =>
    typeof window !== 'undefined' ? parseSectionFromPath(window.location.pathname) : 'courts'
  );
  const [requestedPath, setRequestedPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/courts'
  );
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authBanner, setAuthBanner] = useState<string | null>(null);
  const [guestHoverSection, setGuestHoverSection] = useState<AppSection | null>(null);
  const [activeThread, setActiveThread] = useState<ActiveThreadTarget | null>(null);
  const [calendarCourtId, setCalendarCourtId] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const store = useLoveCourtStore();

  const navigateTo = useCallback((section: AppSection) => {
    setGuestHoverSection(null);
    setActiveSection(section);
    pushSectionUrl(section);
    if (typeof window !== 'undefined') {
      setRequestedPath(window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    const handlePopState = () => {
      setGuestHoverSection(null);
      setRequestedPath(window.location.pathname);
      setActiveSection(parseSectionFromPath(window.location.pathname));
    };

    window.addEventListener('gmp-quota-exceeded', handleQuota);
    window.addEventListener('popstate', handlePopState);
    const unsubGcal = initGoogleCalendarAuth();
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
      window.removeEventListener('popstate', handlePopState);
      unsubGcal();
    };
  }, []);

  const handleOpenAuth = useCallback(
    (tab: 'login' | 'register' = 'login', reason?: string) => {
      setAuthTab(tab);
      setAuthBanner(reason ?? null);
      navigateTo('auth');
    },
    [navigateTo]
  );

  const handleAuthSuccess = (account: AuthAccount) => {
    setAuthBanner(null);
    setGuestHoverSection(null);
    if (account.role === 'court_owner') {
      navigateTo('register-court');
    } else {
      navigateTo('courts');
    }
  };

  const handleBookNowClick = () => {
    navigateTo('courts');
    setTimeout(() => {
      document.getElementById('court-finder')?.scrollIntoView({behavior: 'smooth'});
    }, 60);
  };

  const handleMessageMatch = (player: PlayerProfile) => {
    if (!store.currentUser) {
      handleOpenAuth('login', 'Log in to message your Love Explore matches.');
      return;
    }
    const recipientId = player.accountId || player.id;
    const threadKey = `match:${[store.currentUser.id, recipientId].sort().join(':')}`;
    setActiveThread({
      threadKey,
      threadType: 'match',
      threadTitle: `${player.name} (Love Explore Match)`,
      recipientId,
      recipientName: player.name,
    });
    navigateTo('messages');
  };

  const handleMessageCourt = (court: CourtPlace) => {
    if (!store.currentUser) {
      handleOpenAuth('login', 'Log in to message Cebu court admins directly.');
      return;
    }
    const recipientId = court.ownerAccountId || court.id;
    const threadKey = `court:${court.id}:${store.currentUser.id}`;
    setActiveThread({
      threadKey,
      threadType: 'court',
      threadTitle: `${court.name} · Court Inquiry`,
      recipientId,
      recipientName: court.ownerName || court.name,
    });
    navigateTo('messages');
  };

  const handleMessageCoach = (coach: CoachProfile) => {
    if (!store.currentUser) {
      handleOpenAuth('login', 'Log in to message Cebu coaches directly.');
      return;
    }
    const recipientId = coach.accountId || coach.id;
    const threadKey = `coach:${coach.id}:${store.currentUser.id}`;
    setActiveThread({
      threadKey,
      threadType: 'coach',
      threadTitle: `${coach.name} · Coaching Inquiry`,
      recipientId,
      recipientName: coach.name,
    });
    navigateTo('messages');
  };

  const pendingAdminCount = store.currentUser
    ? store.currentUser.role === 'court_owner'
      ? store.bookings.filter(
          (b) => b.courtOwnerId === store.currentUser!.id && b.status === 'pending'
        ).length
      : store.currentUser.role === 'coach'
        ? store.coachingSessions.filter(
            (cs) => cs.coachAccountId === store.currentUser!.id && cs.status === 'pending'
          ).length
        : 0
    : 0;

  const showGuestBlurOverlay = !store.currentUser && guestHoverSection !== null;

  const renderGuestGate = (title: string, subtitle: string) => (
    <section className="max-w-xl mx-auto px-4 py-16">
      <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-[#1B5E3F]/10 text-[#1B5E3F] flex items-center justify-center mx-auto">
          <Heart className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#14261C]">{title}</h1>
        <p className="text-sm text-[#4A5D52] leading-relaxed">{subtitle}</p>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
          <button
            type="button"
            onClick={() => handleOpenAuth('login', subtitle)}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Log In
          </button>
          <button
            type="button"
            onClick={() => handleOpenAuth('register', subtitle)}
            className="px-5 py-2.5 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            Create an Account
          </button>
        </div>
      </div>
    </section>
  );

  const mainContent = (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#14261C] relative">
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
        currentUser={store.currentUser}
        pendingAdminCount={pendingAdminCount}
        messageCount={store.messages.length}
        onNavigate={navigateTo}
        onOpenAuth={handleOpenAuth}
        onHoverGuestLockedNav={setGuestHoverSection}
        onLogout={() => {
          void store.logout();
          navigateTo('courts');
        }}
      />

      {store.stateError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 text-xs text-red-800 flex items-center justify-center gap-3">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{store.stateError}</span>
          <button
            type="button"
            onClick={() => void store.refreshState()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {store.isLoadingState && !store.stateError && (
        <div className="bg-[#1B5E3F]/5 border-b border-[#E2DDD0] px-4 py-1.5 text-[11px] text-[#4A5D52] flex items-center justify-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B5E3F]" />
          <span>Syncing Cebu courts, coaches, and player schedules...</span>
        </div>
      )}

      {/* Guest Hover Blur Popout for pages aside from Courts */}
      {showGuestBlurOverlay && (
        <div
          onMouseEnter={() => setGuestHoverSection(guestHoverSection)}
          onMouseLeave={() => setGuestHoverSection(null)}
          className="fixed inset-x-0 top-16 bottom-0 z-30 bg-[#14261C]/35 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-md w-full p-7 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#1B5E3F]/10 text-[#1B5E3F] flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#14261C]">
              Want to try exploring a love match? Login or Create an Account
            </h2>
            <p className="text-xs text-[#4A5D52] leading-relaxed">
              Sign in as a Player, Coach, or Court Owner to unlock Love Explore swipes, match
              messaging, rankings, and Cebu court schedules.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Log In
              </button>
              <button
                type="button"
                onClick={() => handleOpenAuth('register')}
                className="px-5 py-2.5 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
              >
                Create an Account
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 transition-all ${showGuestBlurOverlay ? 'blur-sm' : ''}`}>
        {activeSection === 'courts' && (
          <CebuCourtsExplorer
            hasMapsKey={Boolean(MAPS_API_KEY)}
            currentUser={store.currentUser}
            bookings={store.bookings}
            registeredCourts={store.registeredCourts}
            players={store.players}
            friendIds={store.friendIds}
            matchedIds={store.matchedIds}
            isCourtSlotUnavailable={store.isCourtSlotUnavailable}
            onCreateBooking={store.createBooking}
            onNavigateToExplore={() => {
              if (!store.currentUser) {
                handleOpenAuth(
                  'login',
                  'Want to try exploring a love match? Login or Create an Account.'
                );
              } else {
                navigateTo('explore');
              }
            }}
            onNavigateToRegisterCourt={() => {
              if (!store.currentUser) {
                handleOpenAuth(
                  'register',
                  'Create a Court Owner account or log in to pin and verify your court on Google Maps.'
                );
              } else {
                navigateTo('register-court');
              }
            }}
            onViewCourtCalendar={(courtId) => {
              setCalendarCourtId(courtId);
              navigateTo('calendar');
            }}
            onMessageCourt={handleMessageCourt}
            onRequireLoginForBooking={() =>
              handleOpenAuth(
                'login',
                'Please log in or create an account before booking a Cebu tennis court.'
              )
            }
          />
        )}

        {activeSection === 'explore' &&
          (store.currentUser ? (
            <LoveExploreView
              currentUser={store.currentUser}
              players={store.players}
              swipedLeftIds={store.swipedLeftIds}
              swipedRightIds={store.swipedRightIds}
              matchedIds={store.matchedIds}
              onSwipe={store.swipePlayer}
              onResetDeck={store.resetExploreDeck}
              onSendPlayRequest={store.sendPlayRequest}
              onMessageMatch={handleMessageMatch}
              onBookCourtWithMatch={handleBookNowClick}
            />
          ) : (
            renderGuestGate(
              'Want to try exploring a love match? Login or Create an Account',
              'Log in as a Player or Coach to swipe through Cebu tennis partners and message mutual matches.'
            )
          ))}

        {activeSection === 'players' && (
          <PlayersAndGamesView
            currentUser={store.currentUser}
            players={store.players}
            friendIds={store.friendIds}
            sharedGames={store.sharedGames}
            onToggleFriend={store.toggleFriend}
            onGiveKudos={store.giveKudos}
            onSendPlayRequest={store.sendPlayRequest}
            onShareGame={store.shareGame}
            onToggleJoinSharedGame={store.toggleJoinSharedGame}
            onToggleKudosSharedGame={store.toggleKudosSharedGame}
            onRequireLogin={(reason) => handleOpenAuth('login', reason)}
          />
        )}

        {activeSection === 'coaches' && (
          <CoachesView
            currentUser={store.currentUser}
            coaches={store.coaches}
            isCoachSlotUnavailable={store.isCoachSlotUnavailable}
            onBookCoaching={store.bookCoachingSession}
            onMessageCoach={handleMessageCoach}
            onRequireLogin={() =>
              handleOpenAuth('login', 'Log in to request a coaching session in Cebu.')
            }
          />
        )}

        {activeSection === 'calendar' && (
          <CourtCalendarView
            currentUser={store.currentUser}
            registeredCourts={store.registeredCourts}
            coaches={store.coaches}
            blockedSlots={store.blockedSlots}
            occupiedBookings={store.occupiedBookings}
            initialCourtId={calendarCourtId}
            onBlockSlot={store.blockCalendarSlot}
            onUnblockSlot={store.unblockCalendarSlot}
            onBookOpenSlot={() => navigateTo('courts')}
          />
        )}

        {activeSection === 'messages' && (
          <MessagesView
            currentUser={store.currentUser}
            messages={store.messages}
            players={store.players}
            matchedIds={store.matchedIds}
            initialThread={activeThread}
            onSendMessage={store.sendMessage}
            onRequireLogin={() => handleOpenAuth('login')}
          />
        )}

        {activeSection === 'hub' &&
          (store.currentUser ? (
            <MyHubView
              currentUser={store.currentUser}
              bookings={store.bookings}
              registeredCourts={store.registeredCourts}
              playRequests={store.playRequests}
              coachingSessions={store.coachingSessions}
              players={store.players}
              friendIds={store.friendIds}
              matchedIds={store.matchedIds}
              onDecideBooking={store.decideBooking}
              onDecideCoachingSession={store.decideCoachingSession}
              onRespondPlayRequest={store.respondToPlayRequest}
              onUpdateCourt={store.updateCourt}
              onDeleteCourt={store.deleteCourt}
              onGoToCourts={handleBookNowClick}
              onGoToCalendar={() => navigateTo('calendar')}
              onGoToMessages={() => navigateTo('messages')}
              onGoToRegisterCourt={() => navigateTo('register-court')}
            />
          ) : (
            renderGuestGate(
              'Sign in to manage your Love Court Hub',
              'View your pending court booking requests, coaching sessions, and play invites.'
            )
          ))}

        {(activeSection === 'profile' || activeSection === 'settings') && (
          <ProfileSettingsView
            key={activeSection}
            mode={activeSection}
            currentUser={store.currentUser}
            onUpdateProfile={store.updateProfile}
            onNavigateRegisterCourt={() => navigateTo('register-court')}
            onLogout={() => {
              void store.logout();
              navigateTo('courts');
            }}
            onRequireLogin={() => handleOpenAuth('login')}
          />
        )}

        {activeSection === 'register-court' && (
          <RegisterCourtView
            hasMapsKey={Boolean(MAPS_API_KEY)}
            currentUser={store.currentUser}
            onRequireLogin={() =>
              handleOpenAuth(
                'register',
                'Create a Court Owner account or log in to register and verify your court.'
              )
            }
            onRegisterCourt={store.registerCourt}
            onDoneNavigate={() => navigateTo('hub')}
          />
        )}

        {activeSection === 'auth' && (
          <AuthView
            key={authTab}
            initialTab={authTab}
            bannerMessage={authBanner}
            onLogin={store.login}
            onRegister={store.register}
            onSuccess={handleAuthSuccess}
          />
        )}

        {activeSection === 'not-found' && (
          <NotFoundView
            requestedPath={requestedPath}
            currentUser={store.currentUser}
            courtsCount={store.registeredCourts.length}
            playersCount={store.players.length}
            coachesCount={store.coaches.length}
            onNavigate={navigateTo}
            onRequireLogin={(reason) => handleOpenAuth('login', reason)}
          />
        )}
      </main>

      <footer className="border-t border-[#E2DDD0] bg-[#FAF7F0] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4A5D52]">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-[#14261C]">Love Court</p>
            <p>
              Tennis court booking, Love Explore matchmaking, and coaching across Cebu, Philippines.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('courts')}
              className="hover:text-[#14261C] cursor-pointer"
            >
              Courts
            </button>
            <button
              type="button"
              onClick={() =>
                store.currentUser
                  ? navigateTo('explore')
                  : handleOpenAuth(
                      'login',
                      'Want to try exploring a love match? Login or Create an Account.'
                    )
              }
              className="hover:text-[#14261C] cursor-pointer"
            >
              Love Explore
            </button>
            <button
              type="button"
              onClick={() =>
                store.currentUser ? navigateTo('register-court') : handleOpenAuth('register')
              }
              className="hover:text-[#14261C] cursor-pointer"
            >
              Register Your Court
            </button>
            <button
              type="button"
              onClick={() =>
                store.currentUser
                  ? navigateTo('calendar')
                  : handleOpenAuth('login', 'Log in to view court calendars.')
              }
              className="hover:text-[#14261C] cursor-pointer"
            >
              Calendar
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
