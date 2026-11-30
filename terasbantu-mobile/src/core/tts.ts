import type { AppLanguage } from './types';

export interface TtsStateCallbacks {
  onStart: () => void;
  onEnd: () => void;
}

let fallbackTimer: number | null = null;

export function stopReadBack(onEnd?: () => void): void {
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore speech synthesis cancellation issues
    }
  }
  onEnd?.();
}

/**
 * Deterministic built-in on-device Text-to-Speech (TTS) read-back.
 * Uses only the browser/OS speech engine — ZERO AI, ZERO LLM, ZERO STT.
 */
export function speakReadBack(
  text: string,
  lang: AppLanguage,
  callbacks: TtsStateCallbacks
): void {
  stopReadBack();
  callbacks.onStart();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'id' ? 'id-ID' : 'en-US';
      utterance.rate = 0.92; // slightly slower and clearer for older adults
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = lang === 'id' ? 'id' : 'en';
      const preferredVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetPrefix)
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      const startedAt = Date.now();
      let finished = false;
      const done = () => {
        if (!finished) {
          finished = true;
          if (fallbackTimer !== null) {
            window.clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
          callbacks.onEnd();
        }
      };

      const estimatedMs = Math.max(2600, Math.min(8500, text.length * 65));
      utterance.onend = done;
      utterance.onerror = () => {
        // If browser audio is muted/blocked immediately, keep timed visual waveform feedback alive
        if (Date.now() - startedAt < 250) {
          return;
        }
        done();
      };

      window.speechSynthesis.speak(utterance);

      // Safety fallback so speaking state always completes deterministically
      fallbackTimer = window.setTimeout(done, estimatedMs);
      return;
    } catch {
      // Fall back to visual timed playback below
    }
  }

  const estimatedMs = Math.max(2600, Math.min(7000, text.length * 60));
  fallbackTimer = window.setTimeout(() => {
    fallbackTimer = null;
    callbacks.onEnd();
  }, estimatedMs);
}

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    const userAct = (navigator as Navigator & { userActivation?: { isActive?: boolean } })
      .userActivation;
    if (userAct && userAct.isActive === false) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported vibration
    }
  }
}
