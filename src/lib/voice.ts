export interface VoicePreferences {
  enabled: boolean;
  rate: number;
  pitch: number;
}

const DEFAULT_PREFS: VoicePreferences = {
  enabled: true,
  rate: 0.95,
  pitch: 1.0,
};

export function loadVoicePrefs(): VoicePreferences {
  try {
    const raw = localStorage.getItem('medicare_voice_prefs');
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      rate: typeof parsed.rate === 'number' ? parsed.rate : 0.95,
      pitch: typeof parsed.pitch === 'number' ? parsed.pitch : 1.0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveVoicePrefs(prefs: VoicePreferences): void {
  try {
    localStorage.setItem('medicare_voice_prefs', JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function speakReminder(message: string, overridePrefs?: VoicePreferences): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  const prefs = overridePrefs ?? loadVoicePrefs();
  if (!prefs.enabled && !overridePrefs) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = prefs.rate;
    utterance.pitch = prefs.pitch;
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
