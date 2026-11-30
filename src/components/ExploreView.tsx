import React, { useMemo, useState } from 'react';
import { Film, Play, Search, X } from 'lucide-react';
import { Creator, VideoCategory, VideoClip } from '../types/video';
import { formatCompactNumber } from '../utils/format';
import { KineticCanvas } from './KineticCanvas';

const CATEGORIES: Array<'All' | VideoCategory> = [
  'All',
  'Street',
  'Culinary',
  'Sound',
  'Craft',
  'Motion',
  'Outdoors',
];

interface ExploreViewProps {
  clips: VideoClip[];
  creators: Record<string, Creator>;
  likedIds: Set<string>;
  activeHashtag: string | null;
  onClearHashtag: () => void;
  onOpenClipInFeed: (clipId: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  clips,
  creators,
  likedIds,
  activeHashtag,
  onClearHashtag,
  onOpenClipInFeed,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | VideoCategory>('All');
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  const filteredClips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clips.filter((clip) => {
      if (selectedCategory !== 'All' && clip.category !== selectedCategory) {
        return false;
      }
      if (
        activeHashtag &&
        !clip.hashtags.some((tag) => tag.toLowerCase() === activeHashtag.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      const creator = creators[clip.creatorId];
      return (
        clip.caption.toLowerCase().includes(q) ||
        clip.soundTitle.toLowerCase().includes(q) ||
        clip.hashtags.some((t) => t.toLowerCase().includes(q)) ||
        (creator &&
          (creator.handle.toLowerCase().includes(q) ||
            creator.displayName.toLowerCase().includes(q)))
      );
    });
  }, [clips, creators, query, selectedCategory, activeHashtag]);

  return (
    <div className="h-full overflow-y-auto px-4 pt-5 pb-24 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        {/* Header & Search */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              Explore Reels
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Browse short-form stories, sound studies, and creator cuts.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search creators, sounds, #tags..."
              aria-label="Search reels"
              className="h-11 w-full rounded-xl border border-white/10 bg-[#121216] pl-10 pr-9 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF2D55] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                  active
                    ? 'bg-white text-zinc-950'
                    : 'bg-[#121216] text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}

          {activeHashtag && (
            <button
              type="button"
              onClick={onClearHashtag}
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-[#FF2D55]/15 px-3 py-2 text-xs font-semibold text-[#FF2D55] hover:bg-[#FF2D55]/25 whitespace-nowrap shrink-0"
            >
              <span>#{activeHashtag}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Discovery Grid */}
        {filteredClips.length === 0 ? (
          <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#121216] py-16 px-6 text-center">
            <p className="font-display text-base font-semibold text-white">
              No reels match your filter
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Try clearing your search or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
                onClearHashtag();
              }}
              className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredClips.map((clip) => {
              const creator = creators[clip.creatorId];
              const isLiked = likedIds.has(clip.id);
              const totalLikes = clip.likesCount + (isLiked ? 1 : 0);

              return (
                <button
                  key={clip.id}
                  type="button"
                  onClick={() => onOpenClipInFeed(clip.id)}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#121216] text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#FF2D55]"
                >
                  <div className="relative aspect-[9/16] w-full overflow-hidden bg-zinc-950">
                    {clip.mediaType === 'video-file' && clip.videoUrl ? (
                      <video
                        src={clip.videoUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : clip.mediaType === 'kinetic-reel' && clip.kineticConfig ? (
                      <KineticCanvas
                        config={clip.kineticConfig}
                        isPlaying={false}
                        progressRatio={0.25}
                        compact
                      />
                    ) : clip.posterUrl && !brokenImages.has(clip.id) ? (
                      <img
                        src={clip.posterUrl}
                        alt={clip.caption}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => new Set(prev).add(clip.id))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-900 to-black">
                        <Film className="h-8 w-8 text-zinc-600" />
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs font-semibold text-white">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Play className="h-3.5 w-3.5 fill-white" />
                        {formatCompactNumber(clip.viewsCount)}
                      </span>
                      <span className="tabular-nums text-white/80">
                        {formatCompactNumber(totalLikes)} likes
                      </span>
                    </div>
                  </div>

                  <div className="p-3">
                    <p className="line-clamp-2 text-xs leading-snug text-zinc-200">
                      {clip.caption}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-zinc-400">
                      <span className="truncate font-medium text-zinc-300">
                        @{creator?.handle ?? 'creator'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">{clip.category}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
