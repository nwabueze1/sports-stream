import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { QualitySelector } from "./QualitySelector";

interface VideoPlayerProps {
  src: string;
  qualities?: Record<string, string>;
  autoPlay?: boolean;
}

export function VideoPlayer({ src, qualities = {}, autoPlay = true }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [currentQuality, setCurrentQuality] = useState<string>("auto");
  const [hlsLevels, setHlsLevels] = useState<{ index: number; label: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setError(null);

    if (Hls.isSupported()) {
      const hls = new Hls({
        lowLatencyMode: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 6,
        enableWorker: true,
        backBufferLength: 30,
      });

      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (autoPlay) video.play().catch(() => {});
        // Collect levels for quality selector
        const levels = hls.levels.map((level, index) => ({
          index,
          label: `${level.height}p`,
        }));
        setHlsLevels(levels);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              setError("Network error - stream may be offline");
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setError("Playback error");
              hls.destroy();
              break;
          }
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS
      video.src = src;
      if (autoPlay) video.play().catch(() => {});
    }
  }, [src, autoPlay]);

  function handleQualityChange(quality: string) {
    setCurrentQuality(quality);

    if (quality === "auto") {
      // Use HLS.js auto quality
      if (hlsRef.current) {
        hlsRef.current.currentLevel = -1;
      }
    } else if (qualities[quality]) {
      // Approach B: switch to different HLS URL for that quality
      const video = videoRef.current;
      if (!video) return;

      if (hlsRef.current) {
        hlsRef.current.destroy();
      }

      const hls = new Hls({
        lowLatencyMode: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 6,
      });
      hlsRef.current = hls;
      hls.loadSource(qualities[quality]);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
    } else {
      // HLS.js level index for ABR within single stream
      const levelIndex = hlsLevels.find((l) => l.label === quality)?.index;
      if (hlsRef.current && levelIndex !== undefined) {
        hlsRef.current.currentLevel = levelIndex;
      }
    }
  }

  const qualityOptions = Object.keys(qualities).length > 0
    ? Object.keys(qualities)
    : hlsLevels.map((l) => l.label);

  return (
    <div className="relative bg-black rounded-lg overflow-hidden">
      <video
        ref={videoRef}
        className="w-full aspect-video"
        controls
        playsInline
        muted
      />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <p className="text-text-muted text-sm">{error}</p>
        </div>
      )}
      {qualityOptions.length > 0 && (
        <div className="absolute bottom-14 right-3">
          <QualitySelector
            qualities={qualityOptions}
            current={currentQuality}
            onChange={handleQualityChange}
          />
        </div>
      )}
    </div>
  );
}
