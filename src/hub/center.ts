import { set, state, subscribe } from '../app/state';
import { speechAvailable, startSpeech, type SpeechErrorCode, type SpeechSession } from './speech';

const SILENCE_MS = 7000;
const HOLD_MS = 2400;
const ERROR_MS = 3200;
const ANNOUNCE_MS = 1500;
const FADE_MS = 220;

const COPY = {
  listening: 'Listening…',
  blocked: 'Microphone is blocked. Allow it in site settings.',
  network: 'Voice capture needs a connection.',
  unavailable: "Voice capture isn't available in this browser.",
} as const;

function clipTranscript(text: string): string {
  return text.length > 72 ? `…${text.slice(-71)}` : text;
}

export function mountCenter(
  centerBtn: HTMLButtonElement,
  slot: HTMLElement,
  whisper: HTMLElement,
): void {
  let session: SpeechSession | null = null;
  let silenceTimer = 0;
  let holdTimer = 0;
  let errorTimer = 0;
  let announceTimer = 0;
  let clearTextTimer = 0;
  let lastAnnounce = 0;
  let heard = '';
  let stoppingFromRecogniser = false;
  let suppressStopHaptic = false;
  let pendingAnnounce = '';

  whisper.setAttribute('aria-live', 'polite');

  const clearTimers = (): void => {
    window.clearTimeout(silenceTimer);
    window.clearTimeout(holdTimer);
    window.clearTimeout(errorTimer);
    window.clearTimeout(announceTimer);
    window.clearTimeout(clearTextTimer);
    silenceTimer = 0;
    holdTimer = 0;
    errorTimer = 0;
    announceTimer = 0;
    clearTextTimer = 0;
  };

  const announce = (text: string, immediate = false): void => {
    pendingAnnounce = text;
    const now = Date.now();
    const wait = ANNOUNCE_MS - (now - lastAnnounce);
    if (immediate || wait <= 0) {
      window.clearTimeout(announceTimer);
      announceTimer = 0;
      lastAnnounce = now;
      whisper.textContent = text;
      return;
    }
    if (!announceTimer) {
      announceTimer = window.setTimeout(() => {
        announceTimer = 0;
        lastAnnounce = Date.now();
        whisper.textContent = pendingAnnounce;
      }, wait);
    }
  };

  const cancelClearText = (): void => {
    window.clearTimeout(clearTextTimer);
    clearTextTimer = 0;
    whisper.removeEventListener('transitionend', onWhisperFadeEnd);
  };

  const finishHideWhisper = (): void => {
    if (whisper.classList.contains('is-on')) return;
    cancelClearText();
    whisper.textContent = '';
  };

  const onWhisperFadeEnd = (ev: TransitionEvent): void => {
    if (ev.target !== whisper) return;
    if (ev.propertyName !== 'opacity') return;
    finishHideWhisper();
  };

  const showWhisper = (text: string, idle: boolean, immediate = true): void => {
    cancelClearText();
    whisper.classList.toggle('is-idle', idle);
    whisper.classList.add('is-on');
    announce(text, immediate);
  };

  const hideWhisper = (): void => {
    window.clearTimeout(announceTimer);
    announceTimer = 0;
    pendingAnnounce = '';
    whisper.classList.remove('is-on', 'is-idle');
    cancelClearText();
    whisper.addEventListener('transitionend', onWhisperFadeEnd);
    clearTextTimer = window.setTimeout(() => {
      finishHideWhisper();
    }, FADE_MS);
  };

  const setWave = (wave: 'off' | 's2' | 's4'): void => {
    slot.dataset.wave = wave;
  };

  const armSilence = (): void => {
    window.clearTimeout(silenceTimer);
    silenceTimer = window.setTimeout(() => {
      if (state.listening) set({ listening: false });
    }, SILENCE_MS);
  };

  const showError = (code: SpeechErrorCode): void => {
    if (code === 'silent') {
      set({ listening: false });
      return;
    }
    session?.abort();
    session = null;
    heard = '';
    window.clearTimeout(holdTimer);
    window.clearTimeout(silenceTimer);
    window.clearTimeout(errorTimer);
    holdTimer = 0;
    silenceTimer = 0;
    errorTimer = 0;
    suppressStopHaptic = true;
    stoppingFromRecogniser = true;
    if (state.listening) set({ listening: false });
    else {
      centerBtn.setAttribute('aria-pressed', 'false');
      setWave('off');
    }
    stoppingFromRecogniser = false;
    suppressStopHaptic = false;
    const text = code === 'blocked' ? COPY.blocked : code === 'network' ? COPY.network : COPY.unavailable;
    showWhisper(text, false);
    errorTimer = window.setTimeout(() => hideWhisper(), ERROR_MS);
  };

  const beginListen = (): void => {
    if (!speechAvailable()) {
      showError('unavailable');
      return;
    }
    heard = '';
    clearTimers();
    cancelClearText();
    set({ listening: true, menuOpen: false });
  };

  const startSession = (): void => {
    navigator.vibrate?.(12);
    centerBtn.setAttribute('aria-pressed', 'true');
    setWave('s4');
    showWhisper(COPY.listening, true);
    armSilence();
    session = startSpeech({
      onSpeechStart() {
        setWave('s2');
      },
      onSpeechEnd() {
        if (state.listening) setWave('s4');
      },
      onResult(text, isFinal) {
        if (!text) return;
        const firstResult = !heard;
        heard = text;
        showWhisper(clipTranscript(text), false, firstResult || isFinal);
        armSilence();
        if (isFinal) {
          window.dispatchEvent(new CustomEvent('tide:capture', { detail: { text, at: Date.now() } }));
        }
      },
      onError(code) {
        showError(code);
      },
      onEnd() {
        session = null;
        if (state.listening) {
          stoppingFromRecogniser = true;
          set({ listening: false });
          stoppingFromRecogniser = false;
        }
      },
    });
    if (!session) {
      stoppingFromRecogniser = true;
      set({ listening: false });
      stoppingFromRecogniser = false;
    }
  };

  const stopSession = (fromRecogniser: boolean): void => {
    window.clearTimeout(silenceTimer);
    silenceTimer = 0;
    if (!fromRecogniser) session?.abort();
    session = null;
    if (!suppressStopHaptic) navigator.vibrate?.([8, 40, 8]);
    centerBtn.setAttribute('aria-pressed', 'false');
    setWave('off');
    if (heard) {
      showWhisper(clipTranscript(heard), false);
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => hideWhisper(), HOLD_MS);
    } else if (!whisper.classList.contains('is-on') || whisper.textContent === COPY.listening) {
      hideWhisper();
    }
  };

  centerBtn.addEventListener('click', () => {
    if (state.listening) {
      set({ listening: false });
      return;
    }
    beginListen();
  });

  subscribe((s, changed) => {
    if (changed.has('menuOpen') && s.menuOpen && s.listening) {
      set({ listening: false });
    }
    if (changed.has('hubOpen') && !s.hubOpen && s.listening) {
      set({ listening: false });
    }
    if (!changed.has('listening')) return;
    if (s.listening) startSession();
    else stopSession(stoppingFromRecogniser);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && state.listening) set({ listening: false });
  });
}
