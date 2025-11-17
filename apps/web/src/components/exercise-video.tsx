'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';

interface ExerciseVideoProps {
  videoUrl?: string;
  exerciseName: string;
  className?: string;
}

// Extract video ID from YouTube or Vimeo URL
function getVideoEmbedUrl(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // YouTube
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
      let videoId = '';

      if (urlObj.hostname.includes('youtu.be')) {
        videoId = urlObj.pathname.slice(1);
      } else {
        videoId = urlObj.searchParams.get('v') || '';
      }

      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }

    // Vimeo
    if (urlObj.hostname.includes('vimeo.com')) {
      const videoId = urlObj.pathname.split('/')[1];
      if (videoId) {
        return `https://player.vimeo.com/video/${videoId}`;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}

export function ExerciseVideo({ videoUrl, exerciseName, className = '' }: ExerciseVideoProps) {
  const [showVideo, setShowVideo] = useState(false);

  if (!videoUrl) {
    // Show default image when no video
    return (
      <div className={`relative bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg overflow-hidden ${className}`}>
        <div className="aspect-video flex items-center justify-center">
          <div className="text-center p-8">
            <div className="w-20 h-20 mx-auto mb-4 bg-primary/10 rounded-full flex items-center justify-center">
              <svg
                className="w-10 h-10 text-primary/40"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-sm text-gray-500">No demonstration video available</p>
            <p className="text-xs text-gray-400 mt-1">{exerciseName}</p>
          </div>
        </div>
      </div>
    );
  }

  const embedUrl = getVideoEmbedUrl(videoUrl);

  if (!embedUrl) {
    // Invalid video URL, show error state
    return (
      <div className={`relative bg-gray-100 rounded-lg overflow-hidden ${className}`}>
        <div className="aspect-video flex items-center justify-center">
          <div className="text-center p-8">
            <p className="text-sm text-gray-500">Invalid video URL</p>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline mt-2 inline-block"
            >
              Open link
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!showVideo) {
    // Show thumbnail with play button
    return (
      <div
        className={`relative rounded-lg overflow-hidden cursor-pointer group ${className}`}
        onClick={() => setShowVideo(true)}
      >
        <div className="aspect-video bg-gray-900 flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent" />
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-white/90 rounded-full flex items-center justify-center group-hover:bg-white transition-colors mb-4">
              <Play className="w-10 h-10 text-primary ml-1" fill="currentColor" />
            </div>
            <p className="text-white text-sm font-medium">Click to play demonstration</p>
            <p className="text-white/60 text-xs mt-1">{exerciseName}</p>
          </div>
        </div>
      </div>
    );
  }

  // Show embedded video
  return (
    <div className={`relative rounded-lg overflow-hidden ${className}`}>
      <div className="aspect-video">
        <iframe
          src={embedUrl}
          title={exerciseName}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full"
        />
      </div>
    </div>
  );
}
