import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { ResilientImage } from './ResilientImage';
import heroEdnaPhotoreal from '../assets/images/hero_edna_photoreal.jpg';

interface EdnaCinematicStoryProps {
  fallbackImageSrc?: string;
}

const VIDEO_SRC = '/media/edna-story.mp4';
const POSTER_SRC = '/media/edna-story-poster.jpg';

export function EdnaCinematicStory({ fallbackImageSrc = heroEdnaPhotoreal }: EdnaCinematicStoryProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoError) return;
    if (prefersReducedMotion) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [prefersReducedMotion, videoError]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current || videoRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  if (videoError) {
    return (
      <ResilientImage
        src={fallbackImageSrc}
        alt="Underwater ecosystem showing environmental DNA and biodiversity"
        fallbackTitle="Environmental DNA Ecosystem Visualization"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="group relative w-full h-full min-h-[290px] sm:min-h-[340px] aspect-video overflow-hidden bg-[#030E20]"
    >
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        autoPlay={!prefersReducedMotion}
        muted={isMuted}
        loop
        playsInline
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setVideoError(true)}
        aria-label="Full underwater environmental DNA storytelling video"
        className="block w-full h-full object-cover"
      />

      {/* Subtle hover controls: Play/Pause, Sound, Fullscreen */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="p-2 rounded-lg bg-[#030E20]/75 hover:bg-[#0877C9]/90 border border-white/20 text-white backdrop-blur-md transition-colors cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
          className="p-2 rounded-lg bg-[#030E20]/75 hover:bg-[#0877C9]/90 border border-white/20 text-white backdrop-blur-md transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Fullscreen video"
          className="p-2 rounded-lg bg-[#030E20]/75 hover:bg-[#0877C9]/90 border border-white/20 text-white backdrop-blur-md transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
