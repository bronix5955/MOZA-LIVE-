import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Captions,
  Check,
  Disc3,
  Film,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Creator, VideoClip } from '../types/video';
import { formatCompactNumber, formatTimeClock } from '../utils/format';
import { KineticCanvas } from './KineticCanvas';

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

interface VideoStageProps {
  clip: VideoClip;
  creator: Creator;
  isActive: boolean;
  isMuted: boolean;
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowing: boolean;
  commentsCount: number;
  onToggleMute: () => void;
  onToggleLike: (forceLike?: boolean) => void;
  onToggleBookmark: () => void;
  onToggleFollow: () => void;
  onOpenComments: () => void;
  onShare: () => void;
  onSelectHashtag: (tag: string) => void;
  onSelectCreator: (creatorId: string) => void;
}

export const VideoStage: React.FC<VideoStageProps> = ({
  clip,
  creator,
  isActive,
  isMuted,
  isLiked,
  isBookmarked,
  isFollowing,
  commentsCount,
  onToggleMute,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onOpenComments,
  onShare,
  onSelectHashtag,
  onSelectCreator,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(clip.durationSec);
  const [showCaptions, setShowCaptions] = useState(true);
  const [statusFlash, setStatusFlash] = useState<'play' | 'pause' | null>(null);
  const [heartBursts, setHeartBursts] = useState<HeartBurst[]>([]);
  const [imgError, setImgError] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrubBarRef = useRef<HTMLDivElement | null>(null);
  const clickTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  // Reset play state & sync active playback when switching clips
  useEffect(() => {
    if (isActive) {
      setIsPlaying(true);
      setCurrentTime(0);
    } else {
      setIsPlaying(false);
    }
  }, [isActive, clip.id]);

  // Real <video> synchronization for uploaded video files
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || clip.mediaType !== 'video-file') return;

    vid.muted = isMuted;
    if (isActive && isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive, isPlaying, isMuted, clip.mediaType]);

  // Timer loop for photo-reel and kinetic-reel playback
  useEffect(() => {
    if (clip.mediaType === 'video-file') return;
    if (!isActive || !isPlaying || isScrubbing) return;

    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.1;
        if (next >= duration) return 0;
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [clip.mediaType, isActive, isPlaying, isScrubbing, duration]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (clickTimerRef.current) window.clearTimeout(clickTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerStatusFlash = (state: 'play' | 'pause') => {
    setStatusFlash(state);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setStatusFlash(null), 550);
  };

  const togglePlayback = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      triggerStatusFlash(next ? 'play' : 'pause');
      return next;
    });
  };

  const spawnHeart = (clientX: number, clientY: number, rect: DOMRect) => {
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const id = Date.now() + Math.random();
    setHeartBursts((prev) => [...prev, { id, x, y }]);
    window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((b) => b.id !== id));
    }, 800);
  };

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    // Ignore taps originating on interactive controls
    if ((e.target as HTMLElement).closest('button, a, input, [data-scrub]')) {
      return;
    }

    if (clickTimerRef.current !== null) {
      // Double-tap -> heart burst + like
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
      const rect = e.currentTarget.getBoundingClientRect();
      spawnHeart(e.clientX, e.clientY, rect);
      onToggleLike(true);
    } else {
      clickTimerRef.current = window.setTimeout(() => {
        clickTimerRef.current = null;
        togglePlayback();
      }, 210);
    }
  };

  const seekToClientX = (clientX: number) => {
    const bar = scrubBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const targetTime = ratio * duration;
    setCurrentTime(targetTime);
    if (videoRef.current && clip.mediaType === 'video-file') {
      videoRef.current.currentTime = targetTime;
    }
  };

  const handleShareClick = () => {
    onShare();
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  };

  const activeCue = clip.cues?.find(
    (cue) => currentTime >= cue.start && currentTime < cue.end
  );

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const motionClass =
    clip.motionPreset === 'pan'
      ? 'animate-kenburns-pan'
      : clip.motionPreset === 'drift'
      ? 'animate-kenburns-drift'
      : 'animate-kenburns-zoom';

  const displayedLikes = clip.likesCount + (isLiked ? 1 : 0);
  const displayedBookmarks = clip.bookmarksCount + (isBookmarked ? 1 : 0);

  return (
    <div
      onClick={handleStageTap}
      className="relative h-full w-full overflow-hidden bg-[#09090B] select-none cursor-pointer"
    >
      {/* Visual Media Layer */}
      {clip.mediaType === 'video-file' && clip.videoUrl ? (
        <video
          ref={videoRef}
          src={clip.videoUrl}
          loop
          playsInline
          muted={isMuted}
          onLoadedMetadata={(e) => {
            const vidDuration = e.currentTarget.duration;
            if (Number.isFinite(vidDuration) && vidDuration > 0) {
              setDuration(vidDuration);
            }
          }}
          onTimeUpdate={(e) => {
            if (!isScrubbing) {
              setCurrentTime(e.currentTarget.currentTime);
            }
          }}
          className="h-full w-full object-cover"
        />
      ) : clip.mediaType === 'kinetic-reel' && clip.kineticConfig ? (
        <KineticCanvas
          config={clip.kineticConfig}
          isPlaying={isActive && isPlaying}
          progressRatio={progressRatio}
        />
      ) : clip.posterUrl && !imgError ? (
        <img
          src={clip.posterUrl}
          alt={clip.caption}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover will-change-transform ${
            isActive ? motionClass : ''
          } ${!isPlaying ? 'paused-animation' : ''}`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-8 text-center">
          <Film className="mb-3 h-10 w-10 text-zinc-500" />
          <p className="font-display text-lg font-semibold text-zinc-200">
            {creator.displayName}
          </p>
          <p className="mt-1 max-w-xs text-sm text-zinc-400">{clip.caption}</p>
        </div>
      )}

      {/* Top Subtle Contrast Scrim + Top-Right Audio / CC Controls */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />
      <div className="absolute right-3 top-14 sm:top-4 z-20 flex items-center gap-2">
        {clip.cues && clip.cues.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCaptions((prev) => !prev)}
            aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-white ${
              showCaptions
                ? 'bg-white/20 text-white'
                : 'bg-black/45 text-white/60 hover:text-white'
            }`}
          >
            <Captions className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-[#FF2D55]" />}
        </button>
      </div>

      {/* Transient Play / Pause Indicator */}
      {(statusFlash || !isPlaying) && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-transform duration-150">
            {!isPlaying || statusFlash === 'pause' ? (
              <Pause className="h-7 w-7 fill-white" />
            ) : (
              <Play className="h-7 w-7 fill-white translate-x-0.5" />
            )}
          </div>
        </div>
      )}

      {/* Double-Tap Heart Bursts */}
      {heartBursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: burst.x, top: burst.y }}
          className="pointer-events-none absolute z-30 animate-heart-pop"
        >
          <Heart className="h-20 w-20 fill-[#FF2D55] text-[#FF2D55] drop-shadow-[0_6px_24px_rgba(255,45,85,0.65)]" />
        </div>
      ))}

      {/* Bottom Measured Contrast Scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

      {/* Synced Subtitle / Documentary Cue */}
      {showCaptions && activeCue && (
        <div className="pointer-events-none absolute inset-x-4 bottom-36 sm:bottom-36 z-20 flex justify-start pr-16">
          <p className="max-w-[85%] rounded-lg bg-black/65 px-3 py-1.5 text-xs sm:text-sm font-medium text-white backdrop-blur-md">
            {activeCue.text}
          </p>
        </div>
      )}

      {/* Bottom-Left Creator, Caption, Hashtags & Sound */}
      <div className="absolute inset-x-0 bottom-4 z-20 flex items-end justify-between gap-3 px-4 pb-1">
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectCreator(creator.id)}
              className="flex items-center gap-1.5 text-left focus-visible:outline-2 focus-visible:outline-white"
            >
              <span className="font-display text-base font-bold tracking-tight text-white hover:underline">
                @{creator.handle}
              </span>
              {creator.verified && (
                <span
                  aria-label="Verified creator"
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#FF2D55] text-white"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </button>

            <span aria-hidden="true" className="text-xs text-white/45">
              ·
            </span>
            <span className="text-xs text-white/65 whitespace-nowrap">
              {clip.createdAt}
            </span>

            {creator.id !== 'c-you' && (
              <button
                type="button"
                onClick={onToggleFollow}
                className={`ml-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                  isFollowing
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'bg-[#FF2D55] text-white hover:bg-[#E11D48]'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>

          <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-white/95">
            {clip.caption}
          </p>

          {/* Unboxed Hashtags & Views (Zero-Pill Metadata) */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-white/75">
            {clip.hashtags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectHashtag(tag)}
                className="hover:text-white hover:underline transition-colors whitespace-nowrap"
              >
                #{tag}
              </button>
            ))}
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span className="tabular-nums text-white/65 whitespace-nowrap">
              {formatCompactNumber(clip.viewsCount)} views
            </span>
          </div>

          {/* Sound Row */}
          <button
            type="button"
            onClick={onToggleMute}
            className="mt-2.5 flex max-w-full items-center gap-2 text-xs font-medium text-white/90 hover:text-white transition-colors"
          >
            <Music2 className="h-3.5 w-3.5 shrink-0 text-white/80" />
            <span className="truncate">{clip.soundTitle}</span>
            <span aria-hidden="true" className="text-white/45 shrink-0">
              ·
            </span>
            <span className="shrink-0 text-white/65">
              {isMuted ? 'Tap to unmute' : 'Playing'}
            </span>
          </button>
        </div>

        {/* Right-Side Thumb-Zone Action Rail */}
        <div className="flex shrink-0 flex-col items-center gap-3.5 pb-1">
          {/* Creator Avatar + Follow Badge */}
          <div className="relative mb-1">
            <button
              type="button"
              onClick={() => onSelectCreator(creator.id)}
              aria-label={`View ${creator.displayName}`}
              style={{ backgroundColor: creator.avatarColor }}
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white font-display text-sm font-bold text-white shadow-lg transition-transform active:scale-95"
            >
              {creator.avatarInitials}
            </button>
            {creator.id !== 'c-you' && !isFollowing && (
              <button
                type="button"
                onClick={onToggleFollow}
                aria-label={`Follow ${creator.handle}`}
                className="absolute -bottom-2 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full bg-[#FF2D55] text-white shadow-md transition-transform hover:scale-110"
              >
                <Plus className="h-3.5 w-3.5 stroke-[3]" />
              </button>
            )}
          </div>

          {/* Like */}
          <button
            type="button"
            onClick={() => onToggleLike()}
            aria-label={isLiked ? 'Unlike clip' : 'Like clip'}
            className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition-transform group-hover:bg-black/55 group-active:scale-90">
              <Heart
                className={`h-6 w-6 transition-colors ${
                  isLiked
                    ? 'fill-[#FF2D55] text-[#FF2D55]'
                    : 'text-white fill-white/10'
                }`}
              />
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
              {formatCompactNumber(displayedLikes)}
            </span>
          </button>

          {/* Comments */}
          <button
            type="button"
            onClick={onOpenComments}
            aria-label="Open comments"
            className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition-transform group-hover:bg-black/55 group-active:scale-90">
              <MessageCircle className="h-6 w-6 text-white fill-white/10" />
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
              {formatCompactNumber(commentsCount)}
            </span>
          </button>

          {/* Bookmark */}
          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label={isBookmarked ? 'Remove from saved' : 'Save clip'}
            className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition-transform group-hover:bg-black/55 group-active:scale-90">
              <Bookmark
                className={`h-6 w-6 transition-colors ${
                  isBookmarked
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-white fill-white/10'
                }`}
              />
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
              {formatCompactNumber(displayedBookmarks)}
            </span>
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={handleShareClick}
            aria-label="Share clip"
            className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition-transform group-hover:bg-black/55 group-active:scale-90">
              {shareCopied ? (
                <Check className="h-5 w-5 text-emerald-400" />
              ) : (
                <Share2 className="h-6 w-6 text-white" />
              )}
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
              {shareCopied ? 'Copied' : formatCompactNumber(clip.sharesCount)}
            </span>
          </button>

          {/* Spinning Audio Disc */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Play audio track' : 'Mute audio track'}
            className="mt-1 flex h-11 w-11 items-center justify-center rounded-full border-2 border-zinc-700 bg-zinc-900 shadow-lg focus-visible:outline-2 focus-visible:outline-white"
          >
            <Disc3
              className={`h-6 w-6 text-zinc-200 ${
                isActive && isPlaying && !isMuted ? 'animate-disc text-[#FF2D55]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Scrubbable Bottom Playback Timeline */}
      <div
        ref={scrubBarRef}
        data-scrub="true"
        onPointerDown={(e) => {
          setIsScrubbing(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          seekToClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (isScrubbing) seekToClientX(e.clientX);
        }}
        onPointerUp={() => setIsScrubbing(false)}
        className="group absolute inset-x-0 bottom-0 z-30 flex h-5 cursor-ew-resize items-end"
      >
        {isScrubbing && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-md bg-black/80 px-2.5 py-1 font-mono-tabular text-xs text-white backdrop-blur-md">
            {formatTimeClock(currentTime)} / {formatTimeClock(duration)}
          </div>
        )}
        <div className="relative h-1 w-full bg-white/20 transition-all group-hover:h-1.5">
          <div
            className="h-full bg-[#FF2D55] transition-[width] duration-75"
            style={{ width: `${progressRatio * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
};
