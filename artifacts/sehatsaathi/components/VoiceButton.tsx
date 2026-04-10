import React, { useState } from "react";
import { TouchableOpacity, StyleSheet, Animated, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { speak, stopSpeaking } from "@/lib/voice";

interface VoiceButtonProps {
  textToSpeak: string;
  size?: number;
  style?: object;
}

export default function VoiceButton({ textToSpeak, size = 28, style }: VoiceButtonProps) {
  const colors = useColors();
  const { language } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handlePress = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      speak(textToSpeak, language);
      if (Platform.OS === "web" && "speechSynthesis" in window) {
        const check = setInterval(() => {
          if (!window.speechSynthesis.speaking) {
            setIsSpeaking(false);
            clearInterval(check);
          }
        }, 300);
      } else {
        setTimeout(() => setIsSpeaking(false), 3000);
      }
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[
        styles.btn,
        { backgroundColor: isSpeaking ? colors.primary : colors.primaryLight, borderColor: colors.primary },
        style,
      ]}
      activeOpacity={0.8}
    >
      <Feather
        name={isSpeaking ? "volume-2" : "volume-1"}
        size={size}
        color={isSpeaking ? colors.primaryForeground : colors.primary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
});
