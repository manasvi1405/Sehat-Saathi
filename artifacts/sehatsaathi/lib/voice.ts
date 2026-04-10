import { Platform } from "react-native";
import type { Language } from "../context/LanguageContext";

const langCodes: Record<Language, string> = {
  en: "en-US",
  hi: "hi-IN",
  mr: "mr-IN",
  ta: "ta-IN",
  bn: "bn-IN",
};

export function speak(text: string, language: Language = "en") {
  if (Platform.OS !== "web") return;
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langCodes[language] || "en-US";
  utterance.rate = 0.85;
  utterance.pitch = 1;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (Platform.OS !== "web") return;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
