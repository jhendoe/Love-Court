import {Building2, Heart, MessageSquare, Send, ShieldCheck} from 'lucide-react';
import {FormEvent, useEffect, useMemo, useState} from 'react';
import {AuthAccount, DirectMessage, PlayerProfile} from '../types/lovecourt';

export interface ActiveThreadTarget {
  threadKey: string;
  threadType: 'match' | 'court' | 'coach';
  threadTitle: string;
  recipientId: string;
  recipientName: string;
}

interface MessagesViewProps {
  currentUser: AuthAccount | null;
  messages: DirectMessage[];
  players: PlayerProfile[];
  matchedIds: string[];
  initialThread?: ActiveThreadTarget | null;
  onSendMessage: (input: {
    threadKey: string;
    threadType: 'match' | 'court' | 'coach';
    threadTitle: string;
    recipientId: string;
    recipientName: string;
    body: string;
  }) => Promise<{ok: boolean; message?: DirectMessage; error?: string}>;
  onRequireLogin: () => void;
}

export function MessagesView({
  currentUser,
  messages,
  players,
  matchedIds,
  initialThread,
  onSendMessage,
  onRequireLogin,
}: MessagesViewProps) {
  const [selectedThreadKey, setSelectedThreadKey] = useState<string>(
    initialThread?.threadKey ?? ''
  );
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (initialThread) {
      setSelectedThreadKey(initialThread.threadKey);
    }
  }, [initialThread]);

  // Build unified conversation threads: existing message threads + Love Explore matches
  const threads = useMemo(() => {
    const map = new Map<
      string,
      ActiveThreadTarget & {lastBody: string; lastTime: string; msgs: DirectMessage[]}
    >();

    for (const msg of messages) {
      const existing = map.get(msg.threadKey);
      const isMine = currentUser && msg.senderId === currentUser.id;
      const peerId = isMine ? msg.recipientId : msg.senderId;
      const peerName = isMine ? msg.recipientName : msg.senderName;
      const normalizedType: 'match' | 'court' | 'coach' =
        msg.threadType === 'court'
          ? 'court'
          : msg.threadType === 'coach'
            ? 'coach'
            : 'match';

      if (!existing) {
        map.set(msg.threadKey, {
          threadKey: msg.threadKey,
          threadType: normalizedType,
          threadTitle: msg.threadTitle || peerName,
          recipientId: peerId,
          recipientName: peerName,
          lastBody: msg.body,
          lastTime: msg.createdAt,
          msgs: [msg],
        });
      } else {
        existing.msgs.push(msg);
        existing.lastBody = msg.body;
        existing.lastTime = msg.createdAt;
      }
    }

    if (initialThread && !map.has(initialThread.threadKey)) {
      map.set(initialThread.threadKey, {
        ...initialThread,
        lastBody: 'Start your conversation...',
        lastTime: 'New',
        msgs: [],
      });
    }

    // Ensure matched Love Explore players appear as chat threads
    if (currentUser) {
      for (const pid of matchedIds) {
        const p = players.find((pl) => pl.id === pid);
        if (!p) continue;
        const recipientId = p.accountId || p.id;
        const key = `match:${[currentUser.id, recipientId].sort().join(':')}`;
        if (!map.has(key)) {
          map.set(key, {
            threadKey: key,
            threadType: 'match',
            threadTitle: `${p.name} (Love Explore Match)`,
            recipientId,
            recipientName: p.name,
            lastBody: `Matched in ${p.municipality} · Say hello!`,
            lastTime: 'Match',
            msgs: [],
          });
        }
      }
    }

    return Array.from(map.values());
  }, [messages, initialThread, currentUser, matchedIds, players]);

  const activeThread = useMemo(() => {
    return threads.find((t) => t.threadKey === selectedThreadKey) ?? threads[0] ?? null;
  }, [threads, selectedThreadKey]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || !currentUser) return;
    setSending(true);
    const res = await onSendMessage({
      threadKey: activeThread.threadKey,
      threadType: activeThread.threadType,
      threadTitle: activeThread.threadTitle,
      recipientId: activeThread.recipientId,
      recipientName: activeThread.recipientName,
      body: draft.trim(),
    });
    setSending(false);
    if (res.ok) {
      setDraft('');
    }
  };

  if (!currentUser) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-8 text-center space-y-4">
          <MessageSquare className="w-10 h-10 text-[#1D5B8C] mx-auto" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14261C]">
            Sign in to View Messages
          </h1>
          <p className="text-sm text-[#4A5D52]">
            Message your Love Explore matches, ask Cebu courts or coaches questions, and read
            automated booking confirmations or rejections.
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
          >
            Log In or Create Account
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#1D5B8C] mb-1">
          Matches, Court Admins &amp; Coaches Inbox
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
          Messages &amp; Booking Updates
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl overflow-hidden min-h-[540px]">
        {/* Thread List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2DDD0] bg-[#FAF7F0] p-4 space-y-2 overflow-y-auto max-h-[580px]">
          {threads.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4A5D52] space-y-2">
              <p className="font-semibold text-[#14261C]">No conversations yet</p>
              <p>
                Match with someone on Love Explore, inquire with a Cebu court, or submit a booking
                request to start messaging.
              </p>
            </div>
          ) : (
            threads.map((t) => {
              const active = activeThread?.threadKey === t.threadKey;
              const Icon =
                t.threadType === 'court'
                  ? Building2
                  : t.threadType === 'coach'
                    ? ShieldCheck
                    : Heart;
              return (
                <button
                  key={t.threadKey}
                  type="button"
                  onClick={() => setSelectedThreadKey(t.threadKey)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FFFFFF] border-[#1B5E3F] ring-1 ring-[#1B5E3F]'
                      : 'bg-[#FFFFFF]/70 border-[#E2DDD0] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D5B8C]">
                      <Icon className="w-3.5 h-3.5" />
                      {t.threadType === 'court'
                        ? 'Court'
                        : t.threadType === 'coach'
                          ? 'Coach'
                          : 'Love Match'}
                    </span>
                    <span className="text-[11px] text-[#4A5D52]">
                      {t.msgs.length > 0 ? `${t.msgs.length} msgs` : t.lastTime}
                    </span>
                  </div>
                  <p className="font-display text-sm font-bold text-[#14261C] truncate">
                    {t.threadTitle}
                  </p>
                  <p className="text-xs text-[#4A5D52] truncate mt-0.5">{t.lastBody}</p>
                </button>
              );
            })
          )}
        </aside>

        {/* Active Conversation */}
        <div className="lg:col-span-8 flex flex-col justify-between p-6">
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-sm text-[#4A5D52]">
              Select a conversation on the left to read and send messages.
            </div>
          ) : (
            <>
              <div className="border-b border-[#E2DDD0] pb-4 mb-4">
                <p className="text-xs font-semibold text-[#1D5B8C] uppercase tracking-wide">
                  {activeThread.threadType} conversation
                </p>
                <h2 className="font-display text-xl font-bold text-[#14261C]">
                  {activeThread.threadTitle}
                </h2>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[360px] pr-1 mb-4">
                {activeThread.msgs.length === 0 ? (
                  <p className="text-xs text-[#4A5D52] py-8 text-center">
                    No messages yet in this thread. Send the first message below.
                  </p>
                ) : (
                  activeThread.msgs.map((m) => {
                    const isMe = m.senderId === currentUser.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[11px] text-[#4A5D52] mb-1">
                          {isMe ? 'You' : m.senderName}
                        </span>
                        <div
                          className={`max-w-md rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMe
                              ? 'bg-[#1B5E3F] text-[#FAF7F0]'
                              : 'bg-[#FAF7F0] border border-[#E2DDD0] text-[#14261C]'
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="flex gap-2 pt-3 border-t border-[#E2DDD0]">
                <input
                  type="text"
                  required
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${activeThread.recipientName}...`}
                  className="flex-1 px-4 py-2.5 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
