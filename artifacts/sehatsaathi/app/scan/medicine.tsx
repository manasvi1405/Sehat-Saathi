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

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

interface Result {
  name: string;
  howToTake: string;
  usedFor: string;
  sideEffects: string;
  warning: string;
  dosageInfo: string;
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

function InfoRow({ label, value, colors, accent }: { label: string; value: string; colors: any; accent?: string }) {
  if (!value) return null;
  return (
    <View style={[iStyles.field, { backgroundColor: accent || colors.muted }]}>
      <Text style={[iStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[iStyles.value, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

const iStyles = StyleSheet.create({
  field: { borderRadius: 12, padding: 14, gap: 4 },
  label: { fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  value: { fontSize: 18, fontWeight: "600", lineHeight: 26 },
});

export default function ScanMedicineScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { addActivity } = useActivity();

  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const openCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera permission is required to scan medicines.");
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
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
      quality: 0.8,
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
      const res = await fetch(`${API_BASE}/ai/identify-pill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (res.status === 422) { Alert.alert("Not a Medicine", "Please scan a medicine or tablet."); return; }
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setResult(data);
      addActivity({ type: "medicine", title: "Medicine Identified", subtitle: data.name });
    } catch {
      Alert.alert("Error", "Could not identify medicine. Please try a clearer photo.");
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = () => {
    if (!result) return;
    const text = `Medicine: ${result.name}. Used for: ${result.usedFor}. How to take: ${result.howToTake}. Dosage: ${result.dosageInfo}. Side effects: ${result.sideEffects}. Warning: ${result.warning}`;
    setSpeaking(true);
    speakText(text);
    setTimeout(() => setSpeaking(false), 3000);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanMedicine")}</Text>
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
              <Feather name="camera" size={72} color={colors.primary} />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>Scan Your Medicine</Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              Take a photo of any pill, tablet, or medicine strip to get full information
            </Text>
          </View>
        )}

        {image && (
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Analyzing medicine...</Text>
          </View>
        )}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
            <View style={styles.resultHeader}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={[styles.resultTitle, { color: colors.success }]}>Medicine Identified</Text>
            </View>

            <View style={[styles.nameBox, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.nameLabel, { color: colors.mutedForeground }]}>MEDICINE NAME</Text>
              <Text style={[styles.nameValue, { color: colors.primary }]}>{result.name}</Text>
            </View>

            <InfoRow label="Used For" value={result.usedFor} colors={colors} />
            <InfoRow label="How to Take" value={result.howToTake} colors={colors} />
            <InfoRow label="Standard Dosage" value={result.dosageInfo} colors={colors} />
            <InfoRow label="Side Effects" value={result.sideEffects} colors={colors} />

            {result.warning && (
              <View style={[styles.warningBox, { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }]}>
                <Feather name="alert-triangle" size={18} color="#D97706" />
                <Text style={[styles.warningText, { color: "#92400E" }]}>{result.warning}</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleSpeak}
              style={[styles.speakFullBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="volume-2" size={22} color="#fff" />
              <Text style={styles.speakFullBtnText}>Read Aloud</Text>
            </TouchableOpacity>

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
  resultCard: { width: "100%", borderRadius: 20, borderWidth: 2, padding: 20, gap: 14 },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  resultTitle: { fontSize: 20, fontWeight: "800" },
  nameBox: { borderRadius: 14, padding: 16, gap: 4 },
  nameLabel: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  nameValue: { fontSize: 24, fontWeight: "900" },
  warningBox: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1.5, alignItems: "flex-start" },
  warningText: { flex: 1, fontSize: 16, fontWeight: "600", lineHeight: 22 },
  speakFullBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 14 },
  speakFullBtnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  clearBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1 },
  clearBtnText: { fontSize: 16, fontWeight: "600" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
