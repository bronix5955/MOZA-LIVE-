import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Edit3,
  Film,
  Heart,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { Creator, UserProfile, VideoClip } from '../types/video';
import { formatCompactNumber } from '../utils/format';
import { KineticCanvas } from './KineticCanvas';

interface ProfileViewProps {
  profileCreator: Creator;
  isOwnProfile: boolean;
  currentUser: UserProfile;
  allClips: VideoClip[];
  likedIds: Set<string>;
  bookmarkedIds: Set<string>;
  followingIds: Set<string>;
  onUpdateOwnProfile: (next: UserProfile) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenClipInFeed: (clipId: string) => void;
  onDeleteOwnClip: (clipId: string) => void;
  onGoToCreate: () => void;
  onBackToOwnProfile?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profileCreator,
  isOwnProfile,
  currentUser,
  allClips,
  likedIds,
  bookmarkedIds,
  followingIds,
  onUpdateOwnProfile,
  onToggleFollow,
  onOpenClipInFeed,
  onDeleteOwnClip,
  onGoToCreate,
  onBackToOwnProfile,
}) => {
  const [activeTab, setActiveTab] = useState<'videos' | 'liked' | 'saved'>('videos');
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser.displayName);
  const [editBio, setEditBio] = useState(currentUser.bio);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  const creatorVideos = allClips.filter((c) => c.creatorId === profileCreator.id);
  const likedVideos = allClips.filter((c) => likedIds.has(c.id));
  const savedVideos = allClips.filter((c) => bookmarkedIds.has(c.id));

  const displayedVideos =
    activeTab === 'videos'
      ? creatorVideos
      : activeTab === 'liked'
      ? likedVideos
      : savedVideos;

  const totalLikesReceived = creatorVideos.reduce(
    (sum, c) => sum + c.likesCount + (likedIds.has(c.id) ? 1 : 0),
    0
  );

  const isFollowing = followingIds.has(profileCreator.id);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editName.trim() || 'You';
    const initials = trimmedName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
    onUpdateOwnProfile({
      ...currentUser,
      displayName: trimmedName,
      bio: editBio.trim(),
      avatarInitials: initials || 'YO',
    });
    setIsEditing(false);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-5 pb-24 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-4xl">
        {!isOwnProfile && onBackToOwnProfile && (
          <button
            type="button"
            onClick={onBackToOwnProfile}
            className="mb-4 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
          >
            ← Back to your profile
          </button>
        )}

        {/* Profile Header */}
        <div className="flex flex-col gap-5 border-b border-white/8 pb-7 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <div
              style={{ backgroundColor: profileCreator.avatarColor }}
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full font-display text-2xl font-bold text-white shadow-lg"
            >
              {profileCreator.avatarInitials}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-white truncate">
                  {profileCreator.displayName}
                </h1>
                {profileCreator.verified && (
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FF2D55] text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className="text-sm text-zinc-400">@{profileCreator.handle}</p>

              {/* Tabular Stats Row */}
              <div className="mt-3 flex flex-wrap items-center gap-5 text-sm">
                <div>
                  <span className="font-bold tabular-nums text-white">
                    {isOwnProfile ? followingIds.size : 42}
                  </span>{' '}
                  <span className="text-zinc-400">Following</span>
                </div>
                <div>
                  <span className="font-bold tabular-nums text-white">
                    {formatCompactNumber(
                      profileCreator.followersCount + (isFollowing ? 1 : 0)
                    )}
                  </span>{' '}
                  <span className="text-zinc-400">Followers</span>
                </div>
                <div>
                  <span className="font-bold tabular-nums text-white">
                    {formatCompactNumber(totalLikesReceived)}
                  </span>{' '}
                  <span className="text-zinc-400">Likes</span>
                </div>
              </div>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-zinc-300">
                {profileCreator.bio || 'No bio added yet.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isOwnProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditName(currentUser.displayName);
                    setEditBio(currentUser.bio);
                    setIsEditing((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#121216] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={onGoToCreate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Reel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onToggleFollow(profileCreator.id)}
                className={`rounded-xl px-6 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isFollowing
                    ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                    : 'bg-[#FF2D55] text-white hover:bg-[#E11D48]'
                }`}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        </div>

        {/* Inline Edit Profile Drawer */}
        {isOwnProfile && isEditing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 rounded-2xl border border-white/10 bg-[#121216] p-5 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  maxLength={32}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Bio
                </label>
                <input
                  id="profile-bio"
                  type="text"
                  maxLength={120}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {/* Profile Tabs */}
        <div className="mt-5 flex items-center gap-6 border-b border-white/8">
          <button
            type="button"
            onClick={() => setActiveTab('videos')}
            className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'videos'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Film className="h-4 w-4" />
            Videos
            <span className="text-xs tabular-nums text-zinc-500">
              {creatorVideos.length}
            </span>
          </button>

          {isOwnProfile && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('liked')}
                className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'liked'
                    ? 'border-[#FF2D55] text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Heart className="h-4 w-4" />
                Liked
                <span className="text-xs tabular-nums text-zinc-500">
                  {likedVideos.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'saved'
                    ? 'border-[#FF2D55] text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Bookmark className="h-4 w-4" />
                Saved
                <span className="text-xs tabular-nums text-zinc-500">
                  {savedVideos.length}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Video Grid */}
        {displayedVideos.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#121216] py-16 px-6 text-center">
            <p className="font-display text-base font-semibold text-white">
              {activeTab === 'videos'
                ? 'No published reels yet'
                : activeTab === 'liked'
                ? 'No liked reels yet'
                : 'No saved reels yet'}
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {activeTab === 'videos' && isOwnProfile
                ? 'Create a kinetic reel or upload a short clip from the Studio.'
                : 'Double-tap or bookmark reels in the feed to collect them here.'}
            </p>
            {activeTab === 'videos' && isOwnProfile && (
              <button
                type="button"
                onClick={onGoToCreate}
                className="mt-4 rounded-lg bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E11D48] transition-colors"
              >
                Open Creator Studio
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
            {displayedVideos.map((clip) => (
              <div
                key={clip.id}
                className="group relative overflow-hidden rounded-xl border border-white/8 bg-[#121216]"
              >
                <button
                  type="button"
                  onClick={() => onOpenClipInFeed(clip.id)}
                  className="relative block aspect-[9/16] w-full overflow-hidden bg-zinc-950 text-left focus-visible:outline-2 focus-visible:outline-[#FF2D55]"
                >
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
                    <div className="flex h-full w-full items-center justify-center bg-zinc-900">
                      <Film className="h-7 w-7 text-zinc-600" />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs font-semibold text-white">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Play className="h-3.5 w-3.5 fill-white" />
                      {formatCompactNumber(clip.viewsCount)}
                    </span>
                  </div>
                </button>

                {isOwnProfile && clip.isUserCreated && activeTab === 'videos' && (
                  <button
                    type="button"
                    onClick={() => onDeleteOwnClip(clip.id)}
                    aria-label="Delete reel"
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-zinc-300 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100 hover:bg-rose-600 hover:text-white focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
