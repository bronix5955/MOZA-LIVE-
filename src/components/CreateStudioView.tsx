import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Music2,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  KineticReelConfig,
  SoundPreset,
  VideoCategory,
  VideoClip,
} from '../types/video';
import { soundEngine } from '../utils/audioEngine';
import { KineticCanvas } from './KineticCanvas';

const CATEGORIES: VideoCategory[] = [
  'Street',
  'Culinary',
  'Sound',
  'Craft',
  'Motion',
  'Outdoors',
];

const SOUND_OPTIONS: Array<{ id: SoundPreset; label: string }> = [
  { id: 'kinetic-pulse', label: 'Metronome Pulse' },
  { id: 'modular-arp', label: 'Modular Arpeggio' },
  { id: 'rain-lofi', label: 'Rainy Lo-Fi Chords' },
  { id: 'sunset-funk', label: 'Sunset Bassline' },
  { id: 'cafe-chime', label: 'Morning Chimes' },
  { id: 'alpine-drone', label: 'Alpine Sub Drone' },
];

const THEMES: Array<{ id: KineticReelConfig['theme']; label: string; dot: string }> = [
  { id: 'crimson-noir', label: 'Crimson Noir', dot: '#FF2D55' },
  { id: 'cobalt-grid', label: 'Cobalt Grid', dot: '#3B82F6' },
  { id: 'emerald-pulse', label: 'Emerald Pulse', dot: '#10B981' },
  { id: 'amber-mono', label: 'Amber Mono', dot: '#F59E0B' },
];

interface CreateStudioViewProps {
  onPublishClip: (clip: VideoClip) => void;
  onCancel: () => void;
}

export const CreateStudioView: React.FC<CreateStudioViewProps> = ({
  onPublishClip,
  onCancel,
}) => {
  const [mode, setMode] = useState<'upload' | 'kinetic'>('upload');
  const [caption, setCaption] = useState('');
  const [hashtagsRaw, setHashtagsRaw] = useState('cinema, studio, original');
  const [category, setCategory] = useState<VideoCategory>('Motion');
  const [soundPreset, setSoundPreset] = useState<SoundPreset>('modular-arp');
  const [isPreviewingAudio, setIsPreviewingAudio] = useState(false);

  // Video file upload state
  const [videoFileUrl, setVideoFileUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(15);
  const [fileName, setFileName] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Kinetic studio state
  const [headline, setHeadline] = useState('FRAME BY FRAME');
  const [subline, setSubline] = useState('Original 60fps rhythm study');
  const [theme, setTheme] = useState<KineticReelConfig['theme']>('crimson-noir');
  const [bpm, setBpm] = useState(124);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      soundEngine.stop();
    };
  }, []);

  const toggleSoundPreview = () => {
    if (isPreviewingAudio) {
      soundEngine.stop();
      setIsPreviewingAudio(false);
    } else {
      soundEngine.start(soundPreset);
      setIsPreviewingAudio(true);
    }
  };

  const handleSoundChange = (nextPreset: SoundPreset) => {
    setSoundPreset(nextPreset);
    if (isPreviewingAudio) {
      soundEngine.start(nextPreset);
    }
  };

  const acceptVideoFile = (file: File) => {
    if (!file.type.startsWith('video/')) {
      setUploadError('Please select a valid video file (.mp4, .webm, or .mov).');
      return;
    }
    setUploadError(null);
    const objectUrl = URL.createObjectURL(file);
    setVideoFileUrl(objectUrl);
    setFileName(file.name);
    if (!caption) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      setCaption(cleanName);
    }
  };

  const parseHashtags = (): string[] => {
    const tokens = hashtagsRaw
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean);
    return tokens.length > 0 ? Array.from(new Set(tokens)).slice(0, 5) : ['klip'];
  };

  const canPublish =
    mode === 'upload' ? Boolean(videoFileUrl && caption.trim()) : Boolean(headline.trim());

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPublish) return;
    soundEngine.stop();

    const selectedSoundLabel =
      SOUND_OPTIONS.find((s) => s.id === soundPreset)?.label ?? 'Original Sound';

    const newClip: VideoClip = {
      id: `v-user-${Date.now()}`,
      creatorId: 'c-you',
      category,
      caption:
        caption.trim() ||
        (mode === 'kinetic' ? `${headline.trim()} — ${subline.trim()}` : 'Untitled clip'),
      hashtags: parseHashtags(),
      soundTitle: mode === 'upload' ? `Original Audio — ${fileName || 'Clip'}` : selectedSoundLabel,
      soundAuthor: 'you',
      soundPreset,
      durationSec: mode === 'upload' ? Math.max(3, Math.round(videoDuration)) : 14,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      viewsCount: 1,
      createdAt: 'Just now',
      mediaType: mode === 'upload' ? 'video-file' : 'kinetic-reel',
      videoUrl: mode === 'upload' && videoFileUrl ? videoFileUrl : undefined,
      kineticConfig:
        mode === 'kinetic'
          ? {
              theme,
              headline: headline.trim().toUpperCase(),
              subline: subline.trim() || 'Created in Klip Studio',
              bpm,
            }
          : undefined,
      isUserCreated: true,
    };

    onPublishClip(newClip);
  };

  return (
    <div className="h-full overflow-y-auto px-4 pt-5 pb-24 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              Creator Studio
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Upload a vertical video clip or compose a live kinetic reel.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[#121216] p-1 border border-white/8">
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'upload'
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Video
            </button>
            <button
              type="button"
              onClick={() => setMode('kinetic')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'kinetic'
                  ? 'bg-white text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Kinetic Reel
            </button>
          </div>
        </div>

        <form onSubmit={handlePublish} className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Preview Stage (9:16) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-2xl border border-white/10 bg-[#121216] shadow-2xl">
              {mode === 'upload' ? (
                videoFileUrl ? (
                  <video
                    src={videoFileUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) setVideoDuration(d);
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) acceptVideoFile(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex h-full w-full cursor-pointer flex-col items-center justify-center p-6 text-center transition-colors ${
                      dragActive ? 'bg-[#FF2D55]/10' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-900 border border-white/10">
                      <Film className="h-6 w-6 text-[#FF2D55]" />
                    </div>
                    <p className="mt-4 font-display text-base font-semibold text-white">
                      Select video to upload
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      Drag and drop MP4, WebM, or MOV here, or click to browse.
                    </p>
                    <span className="mt-5 rounded-lg bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white">
                      Choose File
                    </span>
                  </div>
                )
              ) : (
                <KineticCanvas
                  config={{
                    theme,
                    headline: headline || 'YOUR HEADLINE',
                    subline: subline || 'Studio motion reel',
                    bpm,
                  }}
                  isPlaying
                  progressRatio={0}
                />
              )}
            </div>

            {mode === 'upload' && videoFileUrl && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 text-xs font-medium text-zinc-400 hover:text-white underline"
              >
                Replace video ({fileName})
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) acceptVideoFile(file);
              }}
              className="hidden"
            />
            {uploadError && (
              <p className="mt-2 text-xs text-rose-400">{uploadError}</p>
            )}
          </div>

          {/* Right Configuration Form */}
          <div className="lg:col-span-7 space-y-5">
            {mode === 'kinetic' && (
              <div className="space-y-4 rounded-2xl border border-white/8 bg-[#121216] p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="kinetic-headline"
                      className="block text-xs font-semibold text-zinc-300"
                    >
                      Headline Text
                    </label>
                    <input
                      id="kinetic-headline"
                      type="text"
                      maxLength={42}
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="kinetic-subline"
                      className="block text-xs font-semibold text-zinc-300"
                    >
                      Subline
                    </label>
                    <input
                      id="kinetic-subline"
                      type="text"
                      maxLength={64}
                      value={subline}
                      onChange={(e) => setSubline(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-zinc-300">
                    Visual Palette
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTheme(t.id)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                          theme === t.id
                            ? 'border-white bg-zinc-800 text-white'
                            : 'border-white/10 bg-zinc-900 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: t.dot }}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
                    <label htmlFor="kinetic-bpm">Tempo</label>
                    <span className="font-mono-tabular text-zinc-400">{bpm} BPM</span>
                  </div>
                  <input
                    id="kinetic-bpm"
                    type="range"
                    min={80}
                    max={160}
                    step={2}
                    value={bpm}
                    onChange={(e) => setBpm(Number(e.target.value))}
                    className="mt-2 w-full accent-[#FF2D55]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-4 rounded-2xl border border-white/8 bg-[#121216] p-5">
              <div>
                <label
                  htmlFor="clip-caption"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Caption
                </label>
                <textarea
                  id="clip-caption"
                  rows={3}
                  maxLength={180}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Describe what viewers are watching..."
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF2D55] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="clip-hashtags"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    Hashtags
                  </label>
                  <input
                    id="clip-hashtags"
                    type="text"
                    value={hashtagsRaw}
                    onChange={(e) => setHashtagsRaw(e.target.value)}
                    placeholder="design, sound, shortfilm"
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF2D55] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="clip-category"
                    className="block text-xs font-semibold text-zinc-300"
                  >
                    Category
                  </label>
                  <select
                    id="clip-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as VideoCategory)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="clip-sound"
                    className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300"
                  >
                    <Music2 className="h-3.5 w-3.5 text-zinc-400" />
                    Soundtrack Synth
                  </label>
                  <button
                    type="button"
                    onClick={toggleSoundPreview}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF2D55] hover:underline"
                  >
                    {isPreviewingAudio ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        Stop Preview
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        Preview Sound
                      </>
                    )}
                  </button>
                </div>
                <select
                  id="clip-sound"
                  value={soundPreset}
                  onChange={(e) => handleSoundChange(e.target.value as SoundPreset)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  {SOUND_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.stop();
                  onCancel();
                }}
                className="rounded-xl border border-white/10 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canPublish}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF2D55] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E11D48] disabled:bg-zinc-800 disabled:text-zinc-500"
              >
                <Check className="h-4 w-4" />
                Publish to Feed
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
