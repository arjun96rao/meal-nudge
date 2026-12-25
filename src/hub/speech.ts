export type SpeechErrorCode = 'blocked' | 'network' | 'silent' | 'unavailable';

export interface SpeechSession {
  abort(): void;
}

export interface SpeechHandlers {
  onSpeechStart(): void;
  onSpeechEnd(): void;
  onResult(text: string, isFinal: boolean): void;
  onError(code: SpeechErrorCode): void;
  onEnd(): void;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): { transcript: string };
  [index: number]: { transcript: string };
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function recognitionCtor(): SpeechRecognitionCtor | undefined {
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function speechAvailable(): boolean {
  return recognitionCtor() !== undefined;
}

function mapError(error: string): SpeechErrorCode {
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'blocked';
  if (error === 'network') return 'network';
  if (error === 'no-speech' || error === 'aborted') return 'silent';
  return 'silent';
}

function transcriptOf(results: SpeechRecognitionResultListLike): { text: string; isFinal: boolean } {
  let text = '';
  let isFinal = true;
  for (let i = 0; i < results.length; i++) {
    const result = results[i] ?? results.item(i);
    const alt = result[0] ?? result.item(0);
    text += alt.transcript;
    if (!result.isFinal) isFinal = false;
  }
  return { text: text.trim(), isFinal };
}

export function startSpeech(handlers: SpeechHandlers): SpeechSession | null {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    handlers.onError('unavailable');
    return null;
  }

  const rec = new Ctor();
  rec.lang = navigator.language;
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;

  let closed = false;

  rec.onspeechstart = () => {
    if (!closed) handlers.onSpeechStart();
  };
  rec.onspeechend = () => {
    if (!closed) handlers.onSpeechEnd();
  };
  rec.onresult = (ev) => {
    if (closed) return;
    const { text, isFinal } = transcriptOf(ev.results);
    handlers.onResult(text, isFinal);
  };
  rec.onerror = (ev) => {
    if (closed) return;
    handlers.onError(mapError(ev.error));
  };
  rec.onend = () => {
    if (closed) return;
    closed = true;
    handlers.onEnd();
  };

  try {
    rec.start();
  } catch {
    handlers.onError('unavailable');
    return null;
  }

  return {
    abort() {
      if (closed) return;
      closed = true;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.onspeechstart = null;
      rec.onspeechend = null;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
    },
  };
}
