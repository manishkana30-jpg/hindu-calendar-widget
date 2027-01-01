"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { useLanguage } from '@/src/context/LanguageContext';

export interface AboutTithiVideoCardProps {
  hasPoster?: boolean;
  className?: string;
}

export function AboutTithiVideoCard({
  hasPoster = true,
  className = '',
}: AboutTithiVideoCardProps) {
  const { isHindi } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userPausedRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);

  const [hasError, setHasError] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Enforce muted properties explicitly on mount for iOS Safari autoplay compliance
    video.defaultMuted = true;
    video.muted = true;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = motionQuery.matches;

    if (motionQuery.matches) {
      video.pause();
      setIsPaused(true);
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      if (event.matches) {
        video.pause();
        setIsPaused(true);
      } else if (!userPausedRef.current) {
        video.play().catch(() => {
          setIsPaused(true);
        });
      }
    };

    motionQuery.addEventListener('change', handleMotionChange);

    // Pause automatically off-screen and resume on re-entry unless user paused manually
    let observer: IntersectionObserver | null = null;
    const targetNode = containerRef.current || video;

    if ('IntersectionObserver' in window && targetNode) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!videoRef.current) continue;
            if (entry.isIntersecting) {
              if (!userPausedRef.current && !reducedMotionRef.current) {
                videoRef.current.play().catch(() => {
                  setIsPaused(true);
                });
              }
            } else {
              videoRef.current.pause();
            }
          }
        },
        { threshold: 0.25 }
      );
      observer.observe(targetNode);
    }

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      if (observer) {
        observer.disconnect();
      }
    };
  }, []);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      userPausedRef.current = false;
      video
        .play()
        .then(() => {
          setIsPaused(false);
        })
        .catch(() => {
          setIsPaused(true);
        });
    } else {
      userPausedRef.current = true;
      video.pause();
      setIsPaused(true);
    }
  }, []);

  const toggleMute = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !video.muted;
    video.muted = nextMuted;
    video.defaultMuted = nextMuted;
    setIsMuted(nextMuted);

    // If the user unmutes while paused after reduced-motion, optionally keep playback natural
    if (!nextMuted && video.paused && !userPausedRef.current) {
      video.play().catch(() => {});
    }
  }, []);

  const playLabel = isHindi ? 'प्रीव्यू वीडियो चलाएँ' : 'Play preview video';
  const pauseLabel = isHindi ? 'प्रीव्यू वीडियो रोकें' : 'Pause preview video';
  const muteLabel = isHindi ? 'वीडियो ध्वनि बंद करें' : 'Mute preview video audio';
  const unmuteLabel = isHindi ? 'वीडियो ध्वनि चालू करें' : 'Unmute preview video audio';

  if (hasError) {
    return (
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#141d34] via-[#0b1224] to-[#1a1006] border border-amber-500/35 shadow-[0_0_24px_rgba(245,158,11,0.16)] flex flex-col items-center justify-center p-3 text-center select-none ${className}`}
      >
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-xl sm:text-2xl mb-2 shadow-[0_0_15px_rgba(245,158,11,0.25)]">
          🕉️
        </div>
        <div className="text-[11px] sm:text-xs font-bold text-amber-200 leading-tight font-outfit">
          Daily Tithi
        </div>
        <div className="mt-1 inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-mono text-amber-400/90">
          <Sparkles size={10} aria-hidden="true" />
          <span>{isHindi ? 'लाइव पंचांग प्रीव्यू' : 'Sunrise Panchang'}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`group relative aspect-square w-full overflow-hidden rounded-2xl bg-[#090e1a] border border-amber-500/35 shadow-[0_0_24px_rgba(245,158,11,0.16)] hover:border-amber-400/60 transition-colors ${className}`}
    >
      <video
        ref={videoRef}
        src="/videos/about-tithi-square.mp4"
        poster={hasPoster ? '/images/about-tithi-poster-1x1.png' : undefined}
        width={640}
        height={640}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setIsPaused(false)}
        onPause={() => setIsPaused(true)}
        onError={() => setHasError(true)}
        className="block w-full h-full object-cover object-center"
      >
        <track
          kind="captions"
          src="/videos/about-tithi-en.vtt"
          srcLang="en"
          label="English"
        />
      </video>

      {/* Subtle top-left LIVE/DEMO ambient frame highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/10"
      />

      {/* Full-surface Play/Pause accessible button overlay */}
      <button
        type="button"
        onClick={togglePlayPause}
        aria-label={isPaused ? playLabel : pauseLabel}
        className="absolute inset-0 z-10 flex items-center justify-center w-full h-full bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-inset rounded-2xl transition-colors hover:bg-black/10"
      >
        {isPaused ? (
          <span className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-950/80 border border-amber-400/60 text-amber-300 shadow-[0_4px_16px_rgba(0,0,0,0.6)] backdrop-blur-md transition-transform group-hover:scale-105">
            <Play size={18} className="translate-x-0.5 fill-amber-300/30" aria-hidden="true" />
          </span>
        ) : (
          <span className="sr-only">{pauseLabel}</span>
        )}
      </button>

      {/* Secondary visible pause hint on hover when playing, keeping bottom-right free for Mute/Unmute */}
      {!isPaused && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-950/75 border border-white/15 text-[9px] font-mono text-neutral-200 backdrop-blur-sm"
        >
          <Pause size={9} aria-hidden="true" />
          <span>{isHindi ? 'रोकें' : 'Pause'}</span>
        </span>
      )}

      {/* Sibling high-contrast Mute/Unmute toggle at bottom-2 right-2 */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={isMuted ? unmuteLabel : muteLabel}
        aria-pressed={!isMuted}
        className="absolute bottom-2 right-2 z-20 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 min-w-[24px] min-h-[24px] rounded-full bg-slate-950/85 hover:bg-slate-900 border border-white/25 hover:border-amber-400/75 text-neutral-100 hover:text-amber-300 shadow-lg backdrop-blur-md cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-1 focus-visible:ring-offset-slate-950"
      >
        {isMuted ? (
          <VolumeX size={14} aria-hidden="true" />
        ) : (
          <Volume2 size={14} className="text-amber-300" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
