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
import VoiceButton from "@/components/VoiceButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

interface Medicine {
  name: string;
  frequency: number;
  timing: string;
}

interface Result {
  medicines: Medicine[];
  rawText: string;
}

function generateEvenTimes(count: number): string[] {
  const wakeHour = 8;
  const sleepHour = 22;
  const interval = count > 1 ? Math.floor((sleepHour - wakeHour) / (count - 1)) : 0;
  return Array.from({ length: count }, (_, i) => {
    const h = wakeHour + i * interval;
    return `${String(h).padStart(2, "0")}:00`;
  });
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
    try {
      const res = await fetch(`${API_BASE}/ai/analyze-prescription`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setResult(data);
      addActivity({
        type: "prescription",
        title: t("prescriptionScanned"),
        subtitle: `${data.medicines?.length || 0} medicines found`,
      });
    } catch {
      Alert.alert("Error", t("invalidImage"));
    } finally {
      setLoading(false);
    }
  };

  const createAutoReminders = async () => {
    if (!result?.medicines?.length) return;
    setCreatingReminders(true);
    try {
      for (const med of result.medicines) {
        const times = generateEvenTimes(med.frequency);
        await addReminder({
          medName: med.name,
          times,
          frequency: med.frequency,
          stockCount: 30,
          fromPrescription: true,
        });
      }
      Alert.alert("Reminders Created!", `${result.medicines.length} reminders have been added.`, [
        { text: "View", onPress: () => router.replace("/(tabs)/reminders" as any) },
        { text: "OK" },
      ]);
    } finally {
      setCreatingReminders(false);
    }
  };

  const voiceText = result
    ? `Prescription found ${result.medicines?.length || 0} medicines: ${result.medicines?.map((m) => `${m.name} ${m.frequency} times a day`).join(", ")}`
    : t("scanPrescription");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanPrescription")}</Text>
        <VoiceButton textToSpeak={voiceText} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}>
        {!image && !loading && (
          <View style={styles.placeholder}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
              <Feather name="file-text" size={72} color={colors.primary} />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>
              Scan Prescription
            </Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              AI will extract medicines and automatically create reminders for you
            </Text>
          </View>
        )}

        {image && (
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t("analyzing")}</Text>
          </View>
        )}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
            <View style={styles.resultHeader}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={[styles.resultTitle, { color: colors.success }]}>{t("prescriptionScanned")}</Text>
            </View>

            {result.medicines?.map((med, idx) => (
              <View key={idx} style={[styles.medItem, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.medName, { color: colors.foreground }]}>{med.name}</Text>
                <Text style={[styles.medFreq, { color: colors.primary }]}>
                  {med.frequency}x/day — {med.timing}
                </Text>
              </View>
            ))}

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
                  <Text style={styles.createBtnText}>{t("createReminders")}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setImage(null); setResult(null); }}
              style={[styles.deleteBtn, { backgroundColor: colors.sosLight, borderColor: colors.sos }]}
            >
              <Feather name="trash-2" size={20} color={colors.sos} />
              <Text style={[styles.deleteBtnText, { color: colors.sos }]}>{t("delete")}</Text>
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
  container: { padding: 20, gap: 24, alignItems: "center" },
  placeholder: { alignItems: "center", gap: 16, paddingVertical: 40 },
  iconCircle: { width: 140, height: 140, borderRadius: 70, alignItems: "center", justifyContent: "center" },
  placeholderTitle: { fontSize: 24, fontWeight: "800" },
  placeholderText: { fontSize: 18, textAlign: "center", lineHeight: 26 },
  previewImage: { width: "100%", height: 250, borderRadius: 16 },
  loadingContainer: { alignItems: "center", gap: 16, paddingVertical: 40 },
  loadingText: { fontSize: 20 },
  resultCard: { width: "100%", borderRadius: 20, borderWidth: 2, padding: 20, gap: 14 },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  resultTitle: { fontSize: 20, fontWeight: "800" },
  medItem: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 6 },
  medName: { fontSize: 20, fontWeight: "700" },
  medFreq: { fontSize: 16, fontWeight: "600" },
  createBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18, borderRadius: 14 },
  createBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 2 },
  deleteBtnText: { fontSize: 18, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
