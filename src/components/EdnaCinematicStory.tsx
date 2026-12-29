import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ResilientImage } from './ResilientImage';
import heroEdnaPhotoreal from '../assets/images/hero_edna_photoreal.jpg';

interface EdnaCinematicStoryProps {
  fallbackImageSrc?: string;
}

const VIDEO_SRC = '/media/edna-story.mp4';
const POSTER_SRC = '/media/edna-story-poster.jpg';

export function EdnaCinematicStory({ fallbackImageSrc = heroEdnaPhotoreal }: EdnaCinematicStoryProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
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
    } else {
      video.play().catch(() => {});
    }
  }, [prefersReducedMotion, videoError]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    if (!video.muted && video.paused) {
      video.play().catch(() => {});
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
    <div className="relative w-full h-full min-h-[290px] sm:min-h-[340px] aspect-video overflow-hidden bg-[#030E20]">
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        poster={POSTER_SRC}
        autoPlay={!prefersReducedMotion}
        muted={isMuted}
        loop
        playsInline
        preload="auto"
        onError={() => setVideoError(true)}
        aria-label="Full underwater environmental DNA storytelling video"
        className="block w-full h-full object-cover"
      />

      {/* Only Sound On / Off control */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
        title={isMuted ? 'Sound On' : 'Sound Off'}
        className="absolute bottom-3 right-3 z-10 p-2 rounded-full bg-[#030E20]/70 hover:bg-[#0877C9]/90 border border-white/25 text-white backdrop-blur-md shadow-sm transition-colors cursor-pointer"
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
