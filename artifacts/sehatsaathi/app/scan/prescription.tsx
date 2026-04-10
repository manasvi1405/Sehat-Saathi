import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, Image, Platform, ScrollView
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useActivity } from "@/context/ActivityContext";
import { useReminders } from "@/context/RemindersContext";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

interface Medicine {
  name: string;
  frequency: number;
  timing: string;
  duration: string;
  usedFor: string;
  howToTake: string;
  totalDoses: number;
  notes: string;
}

interface Result {
  medicines: Medicine[];
  rawText: string;
  doctorNote: string;
}

function generateEvenTimes(count: number): string[] {
  if (count <= 0) return ["08:00"];
  const wakeHour = 8;
  const sleepHour = 22;
  if (count === 1) return ["08:00"];
  const interval = Math.floor((sleepHour - wakeHour) / (count - 1));
  return Array.from({ length: count }, (_, i) => {
    const h = wakeHour + i * interval;
    return `${String(h).padStart(2, "0")}:00`;
  });
}

function speakText(text: string) {
  if (Platform.OS === "web" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.85;
    utt.volume = 1;
    window.speechSynthesis.speak(utt);
  }
}

export default function ScanPrescriptionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { addActivity } = useActivity();
  const { addReminder } = useReminders();

  const [loading, setLoading] = useState(false);
  const [creatingReminders, setCreatingReminders] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera permission is required.");
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      base64: true,
    });
    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      setImage(asset.uri);
      setResult(null);
      if (asset.base64) analyzeImage(asset.base64);
    }
  };

  const openGallery = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      base64: true,
    });
    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      setImage(asset.uri);
      setResult(null);
      if (asset.base64) analyzeImage(asset.base64);
    }
  };

  const analyzeImage = async (base64: string) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/ai/analyze-prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!res.ok) throw new Error("Failed");
      const data: Result = await res.json();
      setResult(data);
      addActivity({
        type: "prescription",
        title: "Prescription Scanned",
        subtitle: `${data.medicines?.length || 0} medicines found`,
      });
    } catch {
      Alert.alert("Error", "Could not read prescription. Please try a clearer photo.");
    } finally {
      setLoading(false);
    }
  };

  const createAutoReminders = async () => {
    if (!result?.medicines?.length) return;
    setCreatingReminders(true);
    try {
      for (const med of result.medicines) {
        const freq = Math.max(1, Math.min(med.frequency || 1, 6));
        const times = generateEvenTimes(freq);
        await addReminder({
          medName: med.name,
          times,
          frequency: freq,
          stockCount: med.totalDoses || 30,
          fromPrescription: true,
        });
      }
      Alert.alert(
        "Reminders Set!",
        `${result.medicines.length} medicine reminder(s) created automatically.`,
        [
          { text: "View Reminders", onPress: () => router.replace("/(tabs)/reminders" as any) },
          { text: "OK" },
        ]
      );
    } finally {
      setCreatingReminders(false);
    }
  };

  const handleSpeak = () => {
    if (!result) return;
    const meds = result.medicines
      .map((m) => `${m.name}: take ${m.frequency} times a day. Used for ${m.usedFor}. ${m.howToTake}.`)
      .join(" ");
    const text = `Prescription has ${result.medicines.length} medicine${result.medicines.length !== 1 ? "s" : ""}. ${meds} ${result.doctorNote ? "Doctor's note: " + result.doctorNote : ""}`;
    setSpeaking(true);
    speakText(text);
    setTimeout(() => setSpeaking(false), 5000);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanPrescription")}</Text>
        {result && (
          <TouchableOpacity onPress={handleSpeak} style={styles.speakBtn}>
            <Feather name={speaking ? "volume-2" : "volume-1"} size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}>
        {!image && !loading && (
          <View style={styles.placeholder}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
              <Feather name="file-text" size={72} color={colors.primary} />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>Scan Prescription</Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              AI reads your prescription — even handwritten — and sets reminders automatically
            </Text>
          </View>
        )}

        {image && (
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Reading prescription...</Text>
          </View>
        )}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
            <View style={styles.resultHeader}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={[styles.resultTitle, { color: colors.success }]}>
                {result.medicines.length} Medicine{result.medicines.length !== 1 ? "s" : ""} Found
              </Text>
            </View>

            {result.doctorNote ? (
              <View style={[styles.doctorNote, { backgroundColor: "#EFF6FF", borderColor: "#3B82F6" }]}>
                <Feather name="info" size={16} color="#2563EB" />
                <Text style={[styles.doctorNoteText, { color: "#1D4ED8" }]}>{result.doctorNote}</Text>
              </View>
            ) : null}

            {result.medicines.map((med, idx) => (
              <View key={idx} style={[styles.medCard, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <View style={styles.medHeader}>
                  <View style={[styles.medNum, { backgroundColor: colors.primary }]}>
                    <Text style={styles.medNumText}>{idx + 1}</Text>
                  </View>
                  <Text style={[styles.medName, { color: colors.foreground }]}>{med.name}</Text>
                </View>

                <View style={styles.medRow}>
                  <Feather name="clock" size={16} color={colors.primary} />
                  <Text style={[styles.medDetail, { color: colors.foreground }]}>
                    {med.frequency}x/day — {med.timing}
                  </Text>
                </View>

                {med.duration ? (
                  <View style={styles.medRow}>
                    <Feather name="calendar" size={16} color={colors.primary} />
                    <Text style={[styles.medDetail, { color: colors.foreground }]}>Duration: {med.duration}</Text>
                  </View>
                ) : null}

                {med.usedFor ? (
                  <View style={styles.medRow}>
                    <Feather name="heart" size={16} color="#EF4444" />
                    <Text style={[styles.medDetail, { color: colors.foreground }]}>Used for: {med.usedFor}</Text>
                  </View>
                ) : null}

                {med.howToTake ? (
                  <View style={styles.medRow}>
                    <Feather name="info" size={16} color={colors.accent} />
                    <Text style={[styles.medDetail, { color: colors.foreground }]}>{med.howToTake}</Text>
                  </View>
                ) : null}

                {med.notes ? (
                  <View style={[styles.noteBox, { backgroundColor: "#FFFBEB" }]}>
                    <Text style={[styles.noteText, { color: "#92400E" }]}>Note: {med.notes}</Text>
                  </View>
                ) : null}
              </View>
            ))}

            <TouchableOpacity onPress={handleSpeak} style={[styles.speakFullBtn, { backgroundColor: colors.accent }]}>
              <Feather name="volume-2" size={22} color="#fff" />
              <Text style={styles.speakFullBtnText}>Read Prescription Aloud</Text>
            </TouchableOpacity>

            {result.medicines.length > 0 && (
              <TouchableOpacity
                onPress={createAutoReminders}
                disabled={creatingReminders}
                style={[styles.createBtn, { backgroundColor: colors.primary }]}
              >
                {creatingReminders ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Feather name="bell" size={22} color="#fff" />
                    <Text style={styles.createBtnText}>Set Auto Reminders</Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => { setImage(null); setResult(null); }}
              style={[styles.clearBtn, { borderColor: colors.border }]}
            >
              <Feather name="refresh-cw" size={18} color={colors.mutedForeground} />
              <Text style={[styles.clearBtnText, { color: colors.mutedForeground }]}>Scan Another</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.btnRow}>
          <TouchableOpacity onPress={openCamera} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
            <Feather name="camera" size={28} color="#fff" />
            <Text style={styles.actionBtnText}>{t("camera")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openGallery} style={[styles.actionBtn, { backgroundColor: colors.accent }]}>
            <Feather name="image" size={28} color="#fff" />
            <Text style={styles.actionBtnText}>{t("gallery")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 20, gap: 12 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: "#fff", flex: 1 },
  speakBtn: { padding: 8 },
  container: { padding: 20, gap: 20, alignItems: "center" },
  placeholder: { alignItems: "center", gap: 16, paddingVertical: 40 },
  iconCircle: { width: 140, height: 140, borderRadius: 70, alignItems: "center", justifyContent: "center" },
  placeholderTitle: { fontSize: 24, fontWeight: "800" },
  placeholderText: { fontSize: 18, textAlign: "center", lineHeight: 26 },
  previewImage: { width: "100%", height: 240, borderRadius: 16 },
  loadingContainer: { alignItems: "center", gap: 16, paddingVertical: 40 },
  loadingText: { fontSize: 20 },
  resultCard: { width: "100%", borderRadius: 20, borderWidth: 2, padding: 20, gap: 16 },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  resultTitle: { fontSize: 20, fontWeight: "800" },
  doctorNote: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  doctorNoteText: { flex: 1, fontSize: 15, fontWeight: "600", lineHeight: 22 },
  medCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  medHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  medNum: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  medNumText: { color: "#fff", fontSize: 14, fontWeight: "800" },
  medName: { fontSize: 20, fontWeight: "800", flex: 1 },
  medRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  medDetail: { flex: 1, fontSize: 16, fontWeight: "500", lineHeight: 22 },
  noteBox: { borderRadius: 8, padding: 10 },
  noteText: { fontSize: 14, fontWeight: "600", lineHeight: 20 },
  speakFullBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 14, borderRadius: 12 },
  speakFullBtnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  createBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18, borderRadius: 14 },
  createBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  clearBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1 },
  clearBtnText: { fontSize: 16, fontWeight: "600" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
