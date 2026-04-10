import React, { useState } from "react";
import { TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator, Platform, Vibration } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { speak } from "@/lib/voice";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

function vibrateDevice() {
  const pattern = [500, 200, 500, 200, 500, 200, 500];
  if (Platform.OS === "web") {
    if ("vibrate" in navigator) navigator.vibrate(pattern);
  } else {
    Vibration.vibrate(pattern);
  }
}

function playLocalAlert(userName: string, language: string) {
  const messages: Record<string, string> = {
    en: `Emergency! ${userName} has pressed the SOS button. Help is being sent.`,
    hi: `आपातकाल! ${userName} ने SOS बटन दबाया है। मदद भेजी जा रही है।`,
    mr: `आपत्काल! ${userName} ने SOS बटण दाबले आहे. मदत पाठवली जात आहे.`,
    ta: `அவசரநிலை! ${userName} SOS பொத்தானை அழுத்தியுள்ளார். உதவி அனுப்பப்படுகிறது.`,
    bn: `জরুরি অবস্থা! ${userName} SOS বোতাম টিপেছেন। সাহায্য পাঠানো হচ্ছে।`,
  };
  const msg = messages[language] || messages.en;
  if (Platform.OS === "web" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(msg);
    utt.volume = 1;
    utt.rate = 0.9;
    window.speechSynthesis.speak(utt);
  }
}

export default function SOSButton() {
  const colors = useColors();
  const { user } = useAuth();
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);

  const handleSOS = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    if (!user || !user.emergencyContacts || user.emergencyContacts.length === 0) {
      Alert.alert("SOS", "Please add emergency contacts in your profile first.");
      return;
    }

    Alert.alert(
      "EMERGENCY SOS",
      `This will alert ${user.emergencyContacts.length} emergency contact(s) with your location. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "SEND SOS", style: "destructive", onPress: sendSOS },
      ]
    );
  };

  const sendSOS = () => {
    setLoading(true);

    vibrateDevice();
    playLocalAlert(user?.name || "Someone", language);

    const getLocation = (): Promise<{ latitude: number; longitude: number }> =>
      new Promise((resolve, reject) => {
        if (Platform.OS === "web") {
          if (!navigator.geolocation) {
            reject(new Error("Geolocation not supported"));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve({ latitude: 0, longitude: 0 }),
            { timeout: 8000, enableHighAccuracy: true }
          );
        } else {
          import("expo-location").then((Location) => {
            Location.requestForegroundPermissionsAsync().then(({ status }) => {
              if (status !== "granted") {
                resolve({ latitude: 0, longitude: 0 });
                return;
              }
              Location.getCurrentPositionAsync({}).then((loc) => {
                resolve({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
              }).catch(() => resolve({ latitude: 0, longitude: 0 }));
            });
          });
        }
      });

    getLocation()
      .then(({ latitude, longitude }) => {
        const hasLocation = latitude !== 0 || longitude !== 0;
        const mapsLink = hasLocation
          ? `https://maps.google.com/?q=${latitude},${longitude}`
          : "Location unavailable";

        const contacts = user!.emergencyContacts.map((c) => c.phone);
        const message = `🚨 EMERGENCY ALERT 🚨\n${user!.name} needs immediate help!\n📍 Location: ${mapsLink}\n⏰ Time: ${new Date().toLocaleTimeString()}\nPlease respond immediately!`;

        return fetch(`${API_BASE}/sos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contacts, message, userName: user!.name }),
        });
      })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        vibrateDevice();
        const contactNames = user!.emergencyContacts.map((c) => c.name).join(", ");
        Alert.alert(
          "SOS Sent!",
          `Emergency alert sent to: ${contactNames}.\nThey have your location and will help you.`
        );
      })
      .catch((err) => {
        setLoading(false);
        Alert.alert("SOS Error", `Could not send SOS: ${err.message}\nPlease call emergency services directly.`);
      });
  };

  return (
    <TouchableOpacity
      onPress={handleSOS}
      style={[styles.btn, { backgroundColor: colors.sos }]}
      activeOpacity={0.85}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#fff" size="large" />
      ) : (
        <>
          <Feather name="alert-triangle" size={32} color="#fff" />
          <Text style={styles.label}>SOS</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
    gap: 2,
  },
  label: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 2,
  },
});
