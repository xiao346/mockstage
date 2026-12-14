import * as THREE from 'three';
import { MediaSlotInfo, TextureFitMode } from '../schema';

export class MediaTextureSlot {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  readonly texture: THREE.CanvasTexture;
  private imageEl: HTMLImageElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private objectUrl: string | null = null;
  private fitMode: TextureFitMode = 'fill';
  private info: MediaSlotInfo | null = null;
  private smartBgTop = '#101520';
  private smartBgBottom = '#1b2436';
  private trimStartSec = 0;
  private trimEndSec = 0;

  constructor(width: number, height: number, maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = true;
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  hasCustomMedia(): boolean {
    return this.imageEl !== null || this.videoEl !== null;
  }

  getInfo(): MediaSlotInfo | null {
    return this.info;
  }

  setFitMode(mode: TextureFitMode): void {
    this.fitMode = mode;
    if (this.hasCustomMedia()) {
      this.redraw();
    }
  }

  setTrim(startSec: number, endSec: number): MediaSlotInfo | null {
    if (!this.info || this.info.kind !== 'video') return this.info;
    const total = this.info.durationSec ?? 5;
    const clampedStart = Math.max(0, Math.min(total - 0.3, startSec));
    const clampedEnd = Math.max(clampedStart + 0.3, Math.min(total, endSec));
    this.trimStartSec = clampedStart;
    this.trimEndSec = clampedEnd;
    this.info = {
      ...this.info,
      trimStartSec: clampedStart,
      trimEndSec: clampedEnd,
    };
    if (this.videoEl && (this.videoEl.currentTime < clampedStart || this.videoEl.currentTime > clampedEnd)) {
      this.videoEl.currentTime = clampedStart;
    }
    return this.info;
  }

  resizeCanvas(width: number, height: number): void {
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    if (this.hasCustomMedia()) {
      this.redraw();
    }
  }

  async loadFile(file: File): Promise<MediaSlotInfo> {
    this.clearSourceOnly();

    const url = URL.createObjectURL(file);
    this.objectUrl = url;

    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        const onLoaded = () => {
          cleanup();
          resolve();
        };
        const onError = () => {
          cleanup();
          reject(new Error(`Failed to decode video: ${file.name}`));
        };
        const cleanup = () => {
          video.removeEventListener('loadeddata', onLoaded);
          video.removeEventListener('error', onError);
        };
        video.addEventListener('loadeddata', onLoaded);
        video.addEventListener('error', onError);
      });

      this.videoEl = video;
      this.texture.generateMipmaps = false;
      this.texture.minFilter = THREE.LinearFilter;
      this.sampleSmartColors(video);
      const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
      this.trimStartSec = 0;
      this.trimEndSec = durationSec;
      this.info = {
        kind: 'video',
        name: file.name,
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        durationSec,
        trimStartSec: 0,
        trimEndSec: durationSec,
      };
      await video.play().catch(() => {});
      this.redraw();
      return this.info;
    }

    const img = new Image();
    img.src = url;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to decode image: ${file.name}`));
    });

    this.imageEl = img;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.sampleSmartColors(img);
    this.info = {
      kind: 'image',
      name: file.name,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
    this.redraw();
    return this.info;
  }

  private sampleSmartColors(source: HTMLImageElement | HTMLVideoElement): void {
    try {
      const probe = document.createElement('canvas');
      probe.width = 16;
      probe.height = 16;
      const pCtx = probe.getContext('2d');
      if (!pCtx) return;
      pCtx.drawImage(source, 0, 0, 16, 16);
      const top = pCtx.getImageData(8, 1, 1, 1).data;
      const bottom = pCtx.getImageData(8, 14, 1, 1).data;
      this.smartBgTop = `rgb(${top[0]}, ${top[1]}, ${top[2]})`;
      this.smartBgBottom = `rgb(${bottom[0]}, ${bottom[1]}, ${bottom[2]})`;
    } catch {
      this.smartBgTop = '#101520';
      this.smartBgBottom = '#1b2436';
    }
  }

  updateVideoFrame(): void {
    if (!this.videoEl || this.videoEl.readyState < 2) return;
    const span = this.trimEndSec - this.trimStartSec;
    if (span > 0.2) {
      if (this.videoEl.currentTime < this.trimStartSec || this.videoEl.currentTime >= this.trimEndSec) {
        this.videoEl.currentTime = this.trimStartSec;
      }
    }
    this.redraw();
  }

  async seekVideoTo(seconds: number): Promise<void> {
    if (!this.videoEl) return;
    const rawSpan = this.trimEndSec - this.trimStartSec;
    const duration = this.videoEl.duration;
    const span = rawSpan > 0.2 ? rawSpan : Number.isFinite(duration) && duration > 0 ? duration : 0;
    if (span <= 0) {
      this.redraw();
      return;
    }
    const base = rawSpan > 0.2 ? this.trimStartSec : 0;
    const target = base + (((seconds % span) + span) % span);
    if (Math.abs(this.videoEl.currentTime - target) < 0.015) {
      this.redraw();
      return;
    }
    await new Promise<void>((resolve) => {
      const video = this.videoEl;
      if (!video) {
        resolve();
        return;
      }
      const timeout = window.setTimeout(() => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      }, 180);
      const onSeeked = () => {
        window.clearTimeout(timeout);
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = target;
    });
    this.redraw();
  }

  setVideoPlaying(playing: boolean): void {
    if (!this.videoEl) return;
    if (playing) {
      void this.videoEl.play().catch(() => {});
    } else {
      this.videoEl.pause();
    }
  }

  redraw(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const source = this.videoEl ?? this.imageEl;
    if (!source) return;

    const sw =
      source instanceof HTMLVideoElement ? source.videoWidth || 1280 : source.naturalWidth || 1280;
    const sh =
      source instanceof HTMLVideoElement ? source.videoHeight || 720 : source.naturalHeight || 720;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    if (this.fitMode === 'smart-fill') {
      const grad = ctx.createLinearGradient(0, 0, 0, ch);
      grad.addColorStop(0, this.smartBgTop);
      grad.addColorStop(1, this.smartBgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      ctx.fillStyle = '#090b10';
      ctx.fillRect(0, 0, cw, ch);
    }

    const srcRatio = sw / sh;
    const dstRatio = cw / ch;

    if (this.fitMode === 'fill') {
      let drawW = cw;
      let drawH = ch;
      let dx = 0;
      let dy = 0;
      if (srcRatio > dstRatio) {
        drawW = ch * srcRatio;
        dx = (cw - drawW) / 2;
      } else {
        drawH = cw / srcRatio;
        dy = (ch - drawH) / 2;
      }
      ctx.drawImage(source, dx, dy, drawW, drawH);
    } else {
      const pad = this.fitMode === 'smart-fill' ? 0.92 : 1.0;
      const availW = cw * pad;
      const availH = ch * pad;
      let drawW = availW;
      let drawH = availH;
      if (srcRatio > availW / availH) {
        drawH = availW / srcRatio;
      } else {
        drawW = availH * srcRatio;
      }
      const dx = (cw - drawW) / 2;
      const dy = (ch - drawH) / 2;
      ctx.drawImage(source, dx, dy, drawW, drawH);
    }

    this.texture.needsUpdate = true;
  }

  clearSourceOnly(): void {
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
      this.videoEl = null;
    }
    this.imageEl = null;
    this.info = null;
    this.trimStartSec = 0;
    this.trimEndSec = 0;
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  dispose(): void {
    this.clearSourceOnly();
    this.texture.dispose();
  }
}
