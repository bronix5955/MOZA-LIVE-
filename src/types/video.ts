export type VideoCategory =
  | 'Street'
  | 'Culinary'
  | 'Sound'
  | 'Craft'
  | 'Motion'
  | 'Outdoors';

export type SoundPreset =
  | 'rain-lofi'
  | 'cafe-chime'
  | 'modular-arp'
  | 'sunset-funk'
  | 'wheel-ambient'
  | 'alpine-drone'
  | 'kinetic-pulse'
  | 'grid-percussion';

export type MotionPreset = 'zoom' | 'pan' | 'drift';

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface Creator {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  verified?: boolean;
  followersCount: number;
}

export interface CommentReply {
  id: string;
  authorHandle: string;
  authorName: string;
  avatarInitials: string;
  avatarColor: string;
  text: string;
  createdAt: string;
  likes: number;
  liked?: boolean;
}

export interface CommentItem {
  id: string;
  authorHandle: string;
  authorName: string;
  avatarInitials: string;
  avatarColor: string;
  text: string;
  createdAt: string;
  likes: number;
  liked?: boolean;
  replies?: CommentReply[];
}

export interface KineticReelConfig {
  theme: 'crimson-noir' | 'cobalt-grid' | 'emerald-pulse' | 'amber-mono';
  headline: string;
  subline: string;
  bpm: number;
}

export interface VideoClip {
  id: string;
  creatorId: string;
  category: VideoCategory;
  caption: string;
  hashtags: string[];
  soundTitle: string;
  soundAuthor: string;
  soundPreset: SoundPreset;
  durationSec: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  viewsCount: number;
  createdAt: string;
  mediaType: 'photo-reel' | 'video-file' | 'kinetic-reel';
  posterUrl?: string;
  videoUrl?: string;
  motionPreset?: MotionPreset;
  kineticConfig?: KineticReelConfig;
  cues?: CaptionCue[];
  isUserCreated?: boolean;
}

export interface UserProfile {
  handle: string;
  displayName: string;
  bio: string;
  avatarInitials: string;
  avatarColor: string;
}

export type AppView = 'feed' | 'explore' | 'create' | 'profile';
export type FeedTab = 'for-you' | 'following';
