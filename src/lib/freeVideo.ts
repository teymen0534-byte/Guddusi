import type { VideoAspectRatio, VideoDuration } from '../types';
import { fetchMusicPlan, scheduleMusicPlan } from './freeMusic';
import { createGrainCanvas, fetchScenePlan, renderPlanFrame } from './mediaScene';

function pickSupportedVideoMime(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  if (typeof MediaRecorder === 'undefined') return 'video/webm';
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c;
  }
  return '';
}

export async function generateFreeVideo(
  prompt: string,
  aspectRatio: VideoAspectRatio = '16:9',
  duration: VideoDuration = '5s',
  onProgress?: (percent: number) => void,
): Promise<{ url: string; mimeType: string; filename: string; text: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Bu tarayıcı ücretsiz video kaydını desteklemiyor.');
  }

  const durationSec = duration === '10s' ? 10 : duration === '8s' ? 8 : 5;
  const width = aspectRatio === '9:16' ? 540 : 960;
  const height = aspectRatio === '9:16' ? 960 : 540;

  onProgress?.(5);
  // Fetch bespoke AI-directed scene visuals and bespoke AI-composed soundtrack in parallel
  const [scenePlan, musicPlan] = await Promise.all([
    fetchScenePlan(prompt),
    fetchMusicPlan(prompt, durationSec),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Video çizim alanı başlatılamadı.');

  const grain = createGrainCanvas();
  const canvasStream = canvas.captureStream(30);

  let audioCtx: AudioContext | null = null;
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      scheduleMusicPlan(audioCtx, dest, musicPlan, durationSec, audioCtx.currentTime + 0.05);
      tracks.push(...dest.stream.getAudioTracks());
    }
  } catch {
    audioCtx = null;
  }

  const combinedStream = new MediaStream(tracks);
  const preferredMime = pickSupportedVideoMime();
  const recorder = preferredMime
    ? new MediaRecorder(combinedStream, { mimeType: preferredMime })
    : new MediaRecorder(combinedStream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  renderPlanFrame(ctx, width, height, scenePlan, 0, grain);

  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const mimeType = recorder.mimeType || preferredMime || 'video/webm';
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('Video kaydedilirken bir hata oluştu.'));
    };
  });

  recorder.start(250);

  const startMs = performance.now();
  const totalMs = durationSec * 1000;

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsedMs = performance.now() - startMs;
      const tSec = Math.min(durationSec, elapsedMs / 1000);
      renderPlanFrame(ctx, width, height, scenePlan, tSec, grain);
      onProgress?.(Math.min(100, 10 + Math.round((elapsedMs / totalMs) * 90)));

      if (elapsedMs < totalMs) {
        window.requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    window.requestAnimationFrame(step);
  });

  if (recorder.state !== 'inactive') {
    recorder.stop();
  }

  const blob = await finished;
  if (audioCtx) {
    try {
      await audioCtx.close();
    } catch {
      // ignore close errors
    }
  }
  canvasStream.getTracks().forEach((t) => t.stop());

  const mimeType = blob.type || preferredMime || 'video/webm';
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const url = URL.createObjectURL(blob);

  return {
    url,
    mimeType,
    filename: `guddusi-video-${Date.now()}.${ext}`,
    text: `“${prompt}” için ${durationSec} saniyelik özgün video ve “${musicPlan.title}” bestesini hazırladım!`,
  };
}
