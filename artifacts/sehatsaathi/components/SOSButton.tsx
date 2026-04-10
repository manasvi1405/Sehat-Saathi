import React, { useState } from "react";
import { TouchableOpacity, Text, StyleSheet, Alert, ActivityIndicator, Platform, Vibration } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export default function SOSButton() {
  const colors = useColors();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);

  const handleSOS = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    if (!user || !user.emergencyContacts || user.emergencyContacts.length === 0) {
      Alert.alert("SOS", "Please add emergency contacts in your profile first.");
      return;
    }

    Alert.alert(
      "EMERGENCY SOS",
      "This will send your location to all emergency contacts. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "SEND SOS",
          style: "destructive",
          onPress: sendSOS,
        },
      ]
    );
  };

  const sendSOS = () => {
    setLoading(true);

    const getLocation = () =>
      new Promise<{ latitude: number; longitude: number }>((resolve, reject) => {
        if (Platform.OS === "web") {
          if (!navigator.geolocation) {
            reject(new Error("Geolocation not supported"));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            (err) => reject(err),
            { timeout: 10000, enableHighAccuracy: true }
          );
        } else {
          import("expo-location").then((Location) => {
            Location.requestForegroundPermissionsAsync().then(({ status }) => {
              if (status !== "granted") {
                reject(new Error("Location permission denied"));
                return;
              }
              Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).then((loc) => {
                resolve({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
              });
            });
          });
        }
      });

    getLocation()
      .then(({ latitude, longitude }) => {
        const mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
        const contacts = user!.emergencyContacts.map((c) => c.phone);
        const message = `EMERGENCY! ${user!.name} needs help. Location: ${mapsLink}`;

        if (Platform.OS === "web" && "vibrate" in navigator) {
          navigator.vibrate([500, 200, 500, 200, 500]);
        } else {
          Vibration.vibrate([500, 200, 500, 200, 500]);
        }

        return fetch(`${API_BASE}/sos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contacts, message, userName: user!.name }),
        });
      })
      .then(() => {
        setLoading(false);
        Alert.alert("SOS Sent!", "Emergency contacts have been notified with your location.");
      })
      .catch((err) => {
        setLoading(false);
        Alert.alert("SOS Error", `Could not send SOS: ${err.message}`);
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
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
    gap: 2,
  },
  label: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14,
    letterSpacing: 1,
  },
});
