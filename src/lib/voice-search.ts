/**
 * Voice Search — Web Speech API wrapper for Hindi/English voice recognition.
 * No external packages needed. Uses built-in SpeechRecognition API.
 */

export type VoiceLang = "en" | "hi" | "auto";

export interface VoiceSearchResult {
  transcript: string;
  alternatives: string[];
  confidence: number;
  language: string;
  duration: number;
  status: "success" | "error" | "timeout" | "cancelled" | "no_speech" | "denied";
  errorType?: string;
  errorMessage?: string;
}

/** Check if browser supports Web Speech API */
export function isVoiceSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
}

/** Get the SpeechRecognition constructor */
function getSpeechRecognition(): any | null {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

/** Get language code for Web Speech API */
function getLangCode(lang: VoiceLang): string {
  switch (lang) {
    case "hi":
      return "hi-IN";
    case "en":
      return "en-IN";
    default:
      return "en-IN"; // Default to English-India (handles Hinglish well)
  }
}

/** Get stored voice language preference */
export function getVoiceLangPref(): VoiceLang {
  if (typeof window === "undefined") return "en";
  return (localStorage.getItem("voiceSearchLang") as VoiceLang) || "en";
}

/** Save voice language preference */
export function setVoiceLangPref(lang: VoiceLang): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("voiceSearchLang", lang);
  }
}

/** Get user-friendly error message */
function getErrorMessage(error: string, isHindi: boolean): string {
  const messages: Record<string, [string, string]> = {
    "no-speech": ["No speech detected. Please try again.", "कोई आवाज़ नहीं मिली। कृपया फिर से कोशिश करें।"],
    "audio-capture": ["Microphone not found. Please check your device.", "माइक्रोफ़ोन नहीं मिला। कृपया अपना डिवाइस जांचें।"],
    "not-allowed": ["Microphone access denied. Please enable it in browser settings.", "माइक्रोफ़ोन अनुमति नहीं दी गई। कृपया ब्राउज़र सेटिंग्स में सक्षम करें।"],
    network: ["Network error. Voice search needs internet.", "नेटवर्क त्रुटि। वॉइस सर्च के लिए इंटरनेट चाहिए।"],
    aborted: ["Voice search cancelled.", "वॉइस सर्च रद्द किया गया।"],
  };
  const pair = messages[error];
  if (pair) return isHindi ? pair[1] : pair[0];
  return isHindi ? "वॉइस सर्च विफल। कृपया टाइप करें।" : "Voice search failed. Please type your search.";
}

export interface VoiceSearchCallbacks {
  onStart: () => void;
  onInterim: (text: string) => void;
  onResult: (result: VoiceSearchResult) => void;
  onEnd: () => void;
}

/**
 * Start a voice recognition session.
 * Returns a stop function, or null if not supported.
 */
export function startVoiceRecognition(
  lang: VoiceLang,
  isHindi: boolean,
  callbacks: VoiceSearchCallbacks
): (() => void) | null {
  const SpeechRec = getSpeechRecognition();
  if (!SpeechRec) return null;

  const recognition = new SpeechRec();
  const langCode = getLangCode(lang);
  recognition.lang = langCode;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let startTimestamp = Date.now();
  let timeoutId: ReturnType<typeof setTimeout>;
  let stopped = false;

  recognition.onstart = () => {
    startTimestamp = Date.now();
    callbacks.onStart();
    // Timeout after 7 seconds of no result
    timeoutId = setTimeout(() => {
      if (!stopped) {
        stopped = true;
        recognition.stop();
        callbacks.onResult({
          transcript: "",
          alternatives: [],
          confidence: 0,
          language: langCode,
          duration: Date.now() - startTimestamp,
          status: "timeout",
          errorType: "timeout",
          errorMessage: getErrorMessage("no-speech", isHindi),
        });
      }
    }, 7000);
  };

  recognition.onresult = (event: any) => {
    clearTimeout(timeoutId);

    let finalTranscript = "";
    let interimTranscript = "";
    const alternatives: string[] = [];
    let confidence = 0;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalTranscript += result[0].transcript;
        for (let j = 0; j < result.length; j++) {
          alternatives.push(result[j].transcript);
        }
        confidence = result[0].confidence;
      } else {
        interimTranscript += result[0].transcript;
      }
    }

    if (interimTranscript) {
      callbacks.onInterim(interimTranscript);
    }

    if (finalTranscript) {
      stopped = true;
      callbacks.onResult({
        transcript: finalTranscript.trim(),
        alternatives,
        confidence,
        language: langCode,
        duration: Date.now() - startTimestamp,
        status: "success",
      });
    }
  };

  recognition.onerror = (event: any) => {
    clearTimeout(timeoutId);
    if (stopped) return;
    stopped = true;

    const duration = Date.now() - startTimestamp;
    const errorType = event.error;

    let status: VoiceSearchResult["status"] = "error";
    if (errorType === "no-speech") status = "no_speech";
    else if (errorType === "not-allowed") status = "denied";
    else if (errorType === "aborted") status = "cancelled";

    callbacks.onResult({
      transcript: "",
      alternatives: [],
      confidence: 0,
      language: langCode,
      duration,
      status,
      errorType,
      errorMessage: getErrorMessage(errorType, isHindi),
    });
  };

  recognition.onend = () => {
    clearTimeout(timeoutId);
    callbacks.onEnd();
  };

  // Start recognition
  try {
    recognition.start();
  } catch {
    return null;
  }

  // Return stop function
  return () => {
    if (!stopped) {
      stopped = true;
      clearTimeout(timeoutId);
      recognition.stop();
      callbacks.onResult({
        transcript: "",
        alternatives: [],
        confidence: 0,
        language: langCode,
        duration: Date.now() - startTimestamp,
        status: "cancelled",
      });
    }
  };
}
