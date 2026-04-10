import React, { useState, useRef } from "react";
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
import VoiceButton from "@/components/VoiceButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

interface Result {
  name: string;
  howToTake: string;
}

export default function ScanMedicineScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { addActivity } = useActivity();

  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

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
    try {
      const res = await fetch(`${API_BASE}/ai/identify-pill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      setResult(data);
      addActivity({
        type: "medicine",
        title: t("medicineIdentified"),
        subtitle: data.name,
      });
    } catch {
      Alert.alert("Error", t("validMedicine"));
    } finally {
      setLoading(false);
    }
  };

  const voiceText = result
    ? `Medicine: ${result.name}. How to take: ${result.howToTake}`
    : t("scanMedicine");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanMedicine")}</Text>
        <VoiceButton textToSpeak={voiceText} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}>
        {!image && !loading && (
          <View style={styles.placeholder}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primaryLight }]}>
              <Feather name="camera" size={72} color={colors.primary} />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>
              Scan Your Medicine
            </Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              Take a photo of your pill or tablet to identify it instantly with AI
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
              <Text style={[styles.resultTitle, { color: colors.success }]}>{t("medicineIdentified")}</Text>
            </View>
            <View style={[styles.resultField, { backgroundColor: colors.muted }]}>
              <Text style={[styles.resultLabel, { color: colors.mutedForeground }]}>Medicine Name</Text>
              <Text style={[styles.resultValue, { color: colors.foreground }]}>{result.name}</Text>
            </View>
            <View style={[styles.resultField, { backgroundColor: colors.muted }]}>
              <Text style={[styles.resultLabel, { color: colors.mutedForeground }]}>How to Take</Text>
              <Text style={[styles.resultValue, { color: colors.foreground }]}>{result.howToTake}</Text>
            </View>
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
  resultField: { borderRadius: 12, padding: 14, gap: 4 },
  resultLabel: { fontSize: 14, fontWeight: "600", textTransform: "uppercase" },
  resultValue: { fontSize: 20, fontWeight: "700" },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 2 },
  deleteBtnText: { fontSize: 18, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
