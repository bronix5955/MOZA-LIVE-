import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  PlusSquare,
  Search,
  User,
} from 'lucide-react';
import { CommentsPanel } from './components/CommentsPanel';
import { CreateStudioView } from './components/CreateStudioView';
import { ExploreView } from './components/ExploreView';
import { ProfileView } from './components/ProfileView';
import { VideoStage } from './components/VideoStage';
import { SEED_COMMENTS, SEED_CREATORS, SEED_VIDEOS } from './data/seedVideos';
import {
  AppView,
  CommentItem,
  Creator,
  FeedTab,
  UserProfile,
  VideoClip,
} from './types/video';
import { soundEngine } from './utils/audioEngine';
import { formatCompactNumber } from './utils/format';

const STORAGE_KEYS = {
  liked: 'klip_liked_ids_v1',
  bookmarked: 'klip_bookmarked_ids_v1',
  following: 'klip_following_ids_v1',
  comments: 'klip_comments_v1',
  profile: 'klip_user_profile_v1',
  userClips: 'klip_user_clips_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  handle: 'you',
  displayName: 'Alex Rivera',
  bio: 'Short-form visual notes, field recordings, and studio experiments.',
  avatarInitials: 'AR',
  avatarColor: '#FF2D55',
};

function loadSet(key: string, fallback: string[]): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set(fallback);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set(fallback);
  } catch {
    return new Set(fallback);
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('feed');
  const [feedTab, setFeedTab] = useState<FeedTab>('for-you');
  const [isMuted, setIsMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileCommentsOpen, setMobileCommentsOpen] = useState(false);
  const [exploreHashtag, setExploreHashtag] = useState<string | null>(null);
  const [inspectedCreatorId, setInspectedCreatorId] = useState<string | null>(null);

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.profile);
      return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [userClips, setUserClips] = useState<VideoClip[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.userClips);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      // Only restore non-blob clips cleanly across reloads
      return Array.isArray(parsed)
        ? parsed.filter((c: VideoClip) => c.mediaType !== 'video-file')
        : [];
    } catch {
      return [];
    }
  });

  const [likedIds, setLikedIds] = useState<Set<string>>(() =>
    loadSet(STORAGE_KEYS.liked, ['v-tokyo-rain'])
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() =>
    loadSet(STORAGE_KEYS.bookmarked, ['v-matcha-pour'])
  );
  const [followingIds, setFollowingIds] = useState<Set<string>>(() =>
    loadSet(STORAGE_KEYS.following, ['c-kenji', 'c-nora'])
  );

  const [commentsByClip, setCommentsByClip] = useState<Record<string, CommentItem[]>>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.comments);
        return raw ? { ...SEED_COMMENTS, ...JSON.parse(raw) } : SEED_COMMENTS;
      } catch {
        return SEED_COMMENTS;
      }
    }
  );

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Persist user state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.liked, JSON.stringify(Array.from(likedIds)));
  }, [likedIds]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.bookmarked,
      JSON.stringify(Array.from(bookmarkedIds))
    );
  }, [bookmarkedIds]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.following,
      JSON.stringify(Array.from(followingIds))
    );
  }, [followingIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.comments, JSON.stringify(commentsByClip));
  }, [commentsByClip]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    const persistable = userClips.filter((c) => c.mediaType !== 'video-file');
    localStorage.setItem(STORAGE_KEYS.userClips, JSON.stringify(persistable));
  }, [userClips]);

  const allCreators = useMemo<Record<string, Creator>>(() => {
    return {
      ...SEED_CREATORS,
      'c-you': {
        id: 'c-you',
        handle: userProfile.handle,
        displayName: userProfile.displayName,
        bio: userProfile.bio,
        avatarColor: userProfile.avatarColor,
        avatarInitials: userProfile.avatarInitials,
        verified: false,
        followersCount: 1280,
      },
    };
  }, [userProfile]);

  const allClips = useMemo<VideoClip[]>(() => {
    return [...userClips, ...SEED_VIDEOS];
  }, [userClips]);

  const feedClips = useMemo<VideoClip[]>(() => {
    if (feedTab === 'following') {
      return allClips.filter(
        (c) => followingIds.has(c.creatorId) || c.creatorId === 'c-you'
      );
    }
    return allClips;
  }, [allClips, feedTab, followingIds]);

  // Clamp active index if feed length shrinks
  useEffect(() => {
    if (activeIndex >= feedClips.length && feedClips.length > 0) {
      setActiveIndex(0);
    }
  }, [feedClips.length, activeIndex]);

  const activeClip = feedClips[activeIndex] ?? null;
  const activeCreator = activeClip ? allCreators[activeClip.creatorId] : null;

  // Sync procedural soundtrack engine when clip or mute state changes
  useEffect(() => {
    if (
      activeView === 'feed' &&
      !isMuted &&
      activeClip &&
      activeClip.mediaType !== 'video-file'
    ) {
      soundEngine.start(activeClip.soundPreset);
    } else {
      soundEngine.stop();
    }
  }, [activeView, isMuted, activeClip]);

  // Detect active snap-scroll slide via IntersectionObserver
  useEffect(() => {
    if (activeView !== 'feed' || !feedContainerRef.current) return;
    const container = feedContainerRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeView, feedClips]);

  const scrollToSlide = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(feedClips.length - 1, index));
      const target = slideRefs.current[clamped];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveIndex(clamped);
      }
    },
    [feedClips.length]
  );

  // Keyboard navigation in feed
  useEffect(() => {
    if (activeView !== 'feed') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, activeIndex, scrollToSlide]);

  const toggleLike = useCallback(
    (clipId: string, forceLike?: boolean) => {
      setLikedIds((prev) => {
        const next = new Set(prev);
        const already = next.has(clipId);
        if (forceLike) {
          if (!already) {
            next.add(clipId);
            if (!isMuted) soundEngine.playLikePop();
          }
        } else if (already) {
          next.delete(clipId);
        } else {
          next.add(clipId);
          if (!isMuted) soundEngine.playLikePop();
        }
        return next;
      });
    },
    [isMuted]
  );

  const toggleBookmark = useCallback((clipId: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(clipId)) next.delete(clipId);
      else next.add(clipId);
      return next;
    });
  }, []);

  const toggleFollow = useCallback((creatorId: string) => {
    if (creatorId === 'c-you') return;
    setFollowingIds((prev) => {
      const next = new Set(prev);
      if (next.has(creatorId)) next.delete(creatorId);
      else next.add(creatorId);
      return next;
    });
  }, []);

  const handleAddComment = useCallback(
    (clipId: string, text: string, replyToCommentId?: string) => {
      setCommentsByClip((prev) => {
        const existing = prev[clipId] ?? [];
        if (replyToCommentId) {
          const updated = existing.map((c) => {
            if (c.id !== replyToCommentId) return c;
            return {
              ...c,
              replies: [
                ...(c.replies ?? []),
                {
                  id: `rep-${Date.now()}`,
                  authorHandle: userProfile.handle,
                  authorName: userProfile.displayName,
                  avatarInitials: userProfile.avatarInitials,
                  avatarColor: userProfile.avatarColor,
                  text,
                  createdAt: 'Just now',
                  likes: 0,
                },
              ],
            };
          });
          return { ...prev, [clipId]: updated };
        }

        const newComment: CommentItem = {
          id: `cm-${Date.now()}`,
          authorHandle: userProfile.handle,
          authorName: userProfile.displayName,
          avatarInitials: userProfile.avatarInitials,
          avatarColor: userProfile.avatarColor,
          text,
          createdAt: 'Just now',
          likes: 0,
        };
        return { ...prev, [clipId]: [newComment, ...existing] };
      });
    },
    [userProfile]
  );

  const handleToggleCommentLike = useCallback(
    (clipId: string, commentId: string, replyId?: string) => {
      setCommentsByClip((prev) => {
        const list = prev[clipId] ?? [];
        const nextList = list.map((c) => {
          if (c.id !== commentId) return c;
          if (replyId && c.replies) {
            return {
              ...c,
              replies: c.replies.map((r) =>
                r.id === replyId
                  ? {
                      ...r,
                      liked: !r.liked,
                      likes: r.liked ? Math.max(0, r.likes - 1) : r.likes + 1,
                    }
                  : r
              ),
            };
          }
          return {
            ...c,
            liked: !c.liked,
            likes: c.liked ? Math.max(0, c.likes - 1) : c.likes + 1,
          };
        });
        return { ...prev, [clipId]: nextList };
      });
    },
    []
  );

  const handleShareClip = useCallback((clip: VideoClip) => {
    const shareText = `${clip.caption} — @${
      allCreators[clip.creatorId]?.handle ?? 'klip'
    }`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    if (navigator.share) {
      navigator.share({ title: 'Klip', text: shareText, url: window.location.href }).catch(() => {});
    }
  }, [allCreators]);

  const openClipInFeed = useCallback(
    (clipId: string) => {
      setFeedTab('for-you');
      setActiveView('feed');
      setMobileCommentsOpen(false);
      const targetIndex = allClips.findIndex((c) => c.id === clipId);
      if (targetIndex >= 0) {
        window.requestAnimationFrame(() => {
          scrollToSlide(targetIndex);
        });
      }
    },
    [allClips, scrollToSlide]
  );

  const handlePublishClip = useCallback(
    (clip: VideoClip) => {
      setUserClips((prev) => [clip, ...prev]);
      setFeedTab('for-you');
      setActiveView('feed');
      window.requestAnimationFrame(() => {
        scrollToSlide(0);
      });
    },
    [scrollToSlide]
  );

  const handleDeleteOwnClip = useCallback((clipId: string) => {
    setUserClips((prev) => prev.filter((c) => c.id !== clipId));
  }, []);

  const suggestedCreators = useMemo(
    () => Object.values(SEED_CREATORS).slice(0, 5),
    []
  );

  const profileTargetCreator =
    (inspectedCreatorId && allCreators[inspectedCreatorId]) || allCreators['c-you'];

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#09090B] text-zinc-100">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col justify-between border-r border-white/8 bg-[#09090B] px-4 py-5">
        <div>
          {/* Single-Element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveView('feed');
              setFeedTab('for-you');
              scrollToSlide(0);
            }}
            className="px-3 py-1 font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF2D55]"
          >
            Klip
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="mt-6 space-y-1">
            <button
              type="button"
              onClick={() => setActiveView('feed')}
              className={`flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'feed'
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              }`}
            >
              <Flame
                className={`h-5 w-5 shrink-0 ${
                  activeView === 'feed' ? 'text-[#FF2D55]' : ''
                }`}
              />
              <span>For You</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('explore')}
              className={`flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'explore'
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              }`}
            >
              <Compass
                className={`h-5 w-5 shrink-0 ${
                  activeView === 'explore' ? 'text-[#FF2D55]' : ''
                }`}
              />
              <span>Explore</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('create')}
              className={`flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'create'
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              }`}
            >
              <PlusSquare
                className={`h-5 w-5 shrink-0 ${
                  activeView === 'create' ? 'text-[#FF2D55]' : ''
                }`}
              />
              <span>Create</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setInspectedCreatorId(null);
                setActiveView('profile');
              }}
              className={`flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'profile'
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
              }`}
            >
              <User
                className={`h-5 w-5 shrink-0 ${
                  activeView === 'profile' ? 'text-[#FF2D55]' : ''
                }`}
              />
              <span>Profile</span>
            </button>
          </nav>

          {/* Suggested Creators */}
          <div className="mt-8 border-t border-white/8 pt-5">
            <h2 className="px-3 text-xs font-semibold text-zinc-400">
              Suggested Creators
            </h2>
            <div className="mt-3 space-y-1.5">
              {suggestedCreators.map((creator) => {
                const following = followingIds.has(creator.id);
                return (
                  <div
                    key={creator.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-white/[0.04] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedCreatorId(creator.id);
                        setActiveView('profile');
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div
                        style={{ backgroundColor: creator.avatarColor }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      >
                        {creator.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-100">
                          {creator.displayName}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500">
                          {formatCompactNumber(creator.followersCount)} followers
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFollow(creator.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        following
                          ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          : 'bg-[#FF2D55]/15 text-[#FF2D55] hover:bg-[#FF2D55] hover:text-white'
                      }`}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Keyboard Shortcut Hint */}
        <div className="border-t border-white/8 px-3 pt-4 text-[11px] text-zinc-500">
          <p>Up / Down to switch reels</p>
          <p className="mt-0.5">Click stage to play / pause</p>
        </div>
      </aside>

      {/* Center Content Area */}
      <main className="relative flex-1 min-w-0 h-full overflow-hidden">
        {activeView === 'feed' && (
          <div className="relative flex h-full w-full items-center justify-center">
            {/* Floating Top Feed Switcher (For You | Following + Search) */}
            <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4">
              <div className="pointer-events-auto lg:hidden">
                <span className="font-display text-lg font-bold tracking-tight text-white drop-shadow">
                  Klip
                </span>
              </div>

              <div className="pointer-events-auto mx-auto flex items-center gap-5 rounded-full bg-black/45 px-4 py-1.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    setFeedTab('following');
                    setActiveIndex(0);
                  }}
                  className={`relative text-sm font-semibold transition-colors whitespace-nowrap ${
                    feedTab === 'following'
                      ? 'text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  Following
                  {feedTab === 'following' && (
                    <span className="absolute -bottom-1 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-[#FF2D55]" />
                  )}
                </button>

                <span aria-hidden="true" className="h-3.5 w-px bg-white/20" />

                <button
                  type="button"
                  onClick={() => {
                    setFeedTab('for-you');
                    setActiveIndex(0);
                  }}
                  className={`relative text-sm font-semibold transition-colors whitespace-nowrap ${
                    feedTab === 'for-you'
                      ? 'text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  For You
                  {feedTab === 'for-you' && (
                    <span className="absolute -bottom-1 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-[#FF2D55]" />
                  )}
                </button>
              </div>

              <div className="pointer-events-auto flex items-center lg:hidden">
                <button
                  type="button"
                  onClick={() => setActiveView('explore')}
                  aria-label="Search reels"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
              <div className="hidden lg:block w-10" />
            </header>

            {feedClips.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 text-center">
                <p className="font-display text-xl font-bold text-white">
                  Your Following feed is quiet
                </p>
                <p className="mt-2 max-w-sm text-sm text-zinc-400">
                  Follow creators from the For You feed or Suggested Creators to see their newest reels here.
                </p>
                <button
                  type="button"
                  onClick={() => setFeedTab('for-you')}
                  className="mt-5 rounded-xl bg-[#FF2D55] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E11D48] transition-colors"
                >
                  Browse For You
                </button>
              </div>
            ) : (
              <>
                {/* Vertical Snap-Scroll Reel Feed */}
                <div
                  ref={feedContainerRef}
                  className="h-full w-full snap-y snap-mandatory overflow-y-auto no-scrollbar pb-14 lg:pb-0"
                >
                  {feedClips.map((clip, idx) => {
                    const creator = allCreators[clip.creatorId];
                    if (!creator) return null;
                    const clipComments = commentsByClip[clip.id] ?? [];

                    return (
                      <div
                        key={clip.id}
                        ref={(el) => {
                          slideRefs.current[idx] = el;
                        }}
                        data-index={idx}
                        className="flex h-full w-full snap-start snap-always items-center justify-center sm:py-4"
                      >
                        <div className="relative h-full w-full sm:h-full sm:max-h-[850px] sm:w-auto sm:aspect-[9/16] sm:rounded-2xl overflow-hidden sm:border sm:border-white/10 shadow-2xl">
                          <VideoStage
                            clip={clip}
                            creator={creator}
                            isActive={idx === activeIndex && activeView === 'feed'}
                            isMuted={isMuted}
                            isLiked={likedIds.has(clip.id)}
                            isBookmarked={bookmarkedIds.has(clip.id)}
                            isFollowing={followingIds.has(creator.id)}
                            commentsCount={clipComments.length}
                            onToggleMute={() => setIsMuted((prev) => !prev)}
                            onToggleLike={(forceLike) => toggleLike(clip.id, forceLike)}
                            onToggleBookmark={() => toggleBookmark(clip.id)}
                            onToggleFollow={() => toggleFollow(creator.id)}
                            onOpenComments={() => setMobileCommentsOpen(true)}
                            onShare={() => handleShareClip(clip)}
                            onSelectHashtag={(tag) => {
                              setExploreHashtag(tag);
                              setActiveView('explore');
                            }}
                            onSelectCreator={(creatorId) => {
                              setInspectedCreatorId(creatorId);
                              setActiveView('profile');
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Up/Down Reel Stepper Controls */}
                <div className="hidden md:flex flex-col gap-2.5 absolute right-5 top-1/2 -translate-y-1/2 z-20">
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="Previous reel"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#121216]/90 text-white backdrop-blur-md transition-colors hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeIndex + 1)}
                    disabled={activeIndex >= feedClips.length - 1}
                    aria-label="Next reel"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#121216]/90 text-white backdrop-blur-md transition-colors hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {activeView === 'explore' && (
          <ExploreView
            clips={allClips}
            creators={allCreators}
            likedIds={likedIds}
            activeHashtag={exploreHashtag}
            onClearHashtag={() => setExploreHashtag(null)}
            onOpenClipInFeed={openClipInFeed}
          />
        )}

        {activeView === 'create' && (
          <CreateStudioView
            onPublishClip={handlePublishClip}
            onCancel={() => setActiveView('feed')}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            profileCreator={profileTargetCreator}
            isOwnProfile={profileTargetCreator.id === 'c-you'}
            currentUser={userProfile}
            allClips={allClips}
            likedIds={likedIds}
            bookmarkedIds={bookmarkedIds}
            followingIds={followingIds}
            onUpdateOwnProfile={setUserProfile}
            onToggleFollow={toggleFollow}
            onOpenClipInFeed={openClipInFeed}
            onDeleteOwnClip={handleDeleteOwnClip}
            onGoToCreate={() => setActiveView('create')}
            onBackToOwnProfile={() => setInspectedCreatorId(null)}
          />
        )}
      </main>

      {/* Desktop Right-Hand Comments & Creator Inspector */}
      {activeView === 'feed' && activeClip && activeCreator && (
        <aside className="hidden xl:block w-[380px] shrink-0 border-l border-white/8 bg-[#121216]">
          <CommentsPanel
            clip={activeClip}
            creator={activeCreator}
            comments={commentsByClip[activeClip.id] ?? []}
            currentUser={userProfile}
            isFollowing={followingIds.has(activeCreator.id)}
            onToggleFollow={() => toggleFollow(activeCreator.id)}
            onAddComment={(text, replyToId) =>
              handleAddComment(activeClip.id, text, replyToId)
            }
            onToggleCommentLike={(commentId, replyId) =>
              handleToggleCommentLike(activeClip.id, commentId, replyId)
            }
          />
        </aside>
      )}

      {/* Mobile & Tablet Slide-Up Comments Bottom Sheet */}
      {activeView === 'feed' && mobileCommentsOpen && activeClip && activeCreator && (
        <div
          onClick={() => setMobileCommentsOpen(false)}
          className="xl:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-[74dvh] w-full overflow-hidden rounded-t-3xl border-t border-white/10 bg-[#121216] shadow-2xl"
          >
            <CommentsPanel
              clip={activeClip}
              creator={activeCreator}
              comments={commentsByClip[activeClip.id] ?? []}
              currentUser={userProfile}
              isFollowing={followingIds.has(activeCreator.id)}
              onToggleFollow={() => toggleFollow(activeCreator.id)}
              onAddComment={(text, replyToId) =>
                handleAddComment(activeClip.id, text, replyToId)
              }
              onToggleCommentLike={(commentId, replyId) =>
                handleToggleCommentLike(activeClip.id, commentId, replyId)
              }
              onCloseMobile={() => setMobileCommentsOpen(false)}
              isMobileSheet
            />
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar (56px compact <= 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-4 items-center border-t border-white/10 bg-[#09090B]/95 backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setActiveView('feed')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeView === 'feed' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <Flame
            className={`h-5 w-5 ${activeView === 'feed' ? 'text-[#FF2D55]' : ''}`}
          />
          <span>For You</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('explore')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeView === 'explore' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <Compass
            className={`h-5 w-5 ${activeView === 'explore' ? 'text-[#FF2D55]' : ''}`}
          />
          <span>Explore</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('create')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeView === 'create' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <PlusSquare
            className={`h-5 w-5 ${activeView === 'create' ? 'text-[#FF2D55]' : ''}`}
          />
          <span>Create</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setInspectedCreatorId(null);
            setActiveView('profile');
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeView === 'profile' ? 'text-white' : 'text-zinc-500'
          }`}
        >
          <User
            className={`h-5 w-5 ${activeView === 'profile' ? 'text-[#FF2D55]' : ''}`}
          />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}
