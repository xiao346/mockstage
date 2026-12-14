export interface ActiveScreenCapture {
  stream: MediaStream;
  stop: () => Promise<File | null>;
  cancel: () => void;
}

export function isScreenCaptureSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
  );
}

export async function startScreenCapture(
  onAutoEnded: (file: File | null) => void
): Promise<ActiveScreenCapture> {
  if (!isScreenCaptureSupported()) {
    throw new Error('Display capture is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      frameRate: { ideal: 60, max: 60 },
    },
    audio: false,
  });

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 10_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  let settled = false;
  let resolveStop: ((file: File | null) => void) | null = null;

  const finalize = () => {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    if (chunks.length === 0) return null;
    const blob = new Blob(chunks, { type: mimeType });
    const file = new File([blob], `screen-capture-${Date.now()}.webm`, {
      type: mimeType,
    });
    return file;
  };

  recorder.onstop = () => {
    if (settled) return;
    settled = true;
    const file = finalize();
    if (resolveStop) {
      resolveStop(file);
    } else {
      onAutoEnded(file);
    }
  };

  const [videoTrack] = stream.getVideoTracks();
  if (videoTrack) {
    videoTrack.addEventListener('ended', () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    });
  }

  recorder.start(250);

  return {
    stream,
    stop: () =>
      new Promise<File | null>((resolve) => {
        if (settled) {
          resolve(null);
          return;
        }
        resolveStop = resolve;
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          settled = true;
          resolve(finalize());
        }
      }),
    cancel: () => {
      settled = true;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      for (const track of stream.getTracks()) {
        track.stop();
      }
    },
  };
}
