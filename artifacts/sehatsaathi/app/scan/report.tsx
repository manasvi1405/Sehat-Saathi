import React, { useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, Image, Platform, ScrollView
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useActivity } from "@/context/ActivityContext";
import VoiceButton from "@/components/VoiceButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

interface Result {
  advice: string;
  summary: string;
}

export default function ScanReportScreen() {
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

  const openDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets[0]) {
        Alert.alert(
          "File uploaded",
          "Document uploaded. For best results, use an image scan of the report.",
          [{ text: "OK" }]
        );
      }
    } catch {
      Alert.alert("Error", "Failed to pick document");
    }
  };

  const analyzeImage = async (base64: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/ai/analyze-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setResult(data);
      addActivity({
        type: "report",
        title: t("reportAnalyzed"),
        subtitle: data.summary,
      });
    } catch {
      Alert.alert("Error", t("invalidImage"));
    } finally {
      setLoading(false);
    }
  };

  const voiceText = result
    ? `Health report analysis: ${result.advice}`
    : t("scanReport");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: "#7C3AED", paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanReport")}</Text>
        <VoiceButton textToSpeak={voiceText} />
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}>
        {!image && !loading && (
          <View style={styles.placeholder}>
            <View style={[styles.iconCircle, { backgroundColor: "#EDE9FE" }]}>
              <Feather name="bar-chart-2" size={72} color="#7C3AED" />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>
              Analyze Health Report
            </Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              Upload or scan your blood test, X-ray or any health report for AI-powered advice
            </Text>
          </View>
        )}

        {image && (
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>{t("analyzing")}</Text>
          </View>
        )}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: "#7C3AED" }]}>
            <View style={styles.resultHeader}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={[styles.resultTitle, { color: colors.success }]}>{t("reportAnalyzed")}</Text>
            </View>
            <View style={[styles.resultField, { backgroundColor: "#EDE9FE" }]}>
              <Text style={[styles.resultLabel, { color: "#7C3AED" }]}>Summary</Text>
              <Text style={[styles.resultValue, { color: colors.foreground }]}>{result.summary}</Text>
            </View>
            <View style={[styles.adviceField, { backgroundColor: colors.successLight }]}>
              <View style={styles.adviceHeader}>
                <Feather name="heart" size={20} color={colors.success} />
                <Text style={[styles.adviceLabel, { color: colors.success }]}>Health Advice</Text>
              </View>
              <Text style={[styles.adviceText, { color: colors.foreground }]}>{result.advice}</Text>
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
          <TouchableOpacity onPress={openCamera} style={[styles.actionBtn, { backgroundColor: "#7C3AED" }]}>
            <Feather name="camera" size={28} color="#fff" />
            <Text style={styles.actionBtnText}>{t("camera")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openGallery} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
            <Feather name="image" size={28} color="#fff" />
            <Text style={styles.actionBtnText}>{t("gallery")}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={openDocument}
          style={[styles.docBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
        >
          <Feather name="upload" size={22} color={colors.primary} />
          <Text style={[styles.docBtnText, { color: colors.primary }]}>{t("uploadFile")}</Text>
        </TouchableOpacity>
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
  resultLabel: { fontSize: 14, fontWeight: "700", textTransform: "uppercase" },
  resultValue: { fontSize: 18, fontWeight: "600", lineHeight: 26 },
  adviceField: { borderRadius: 12, padding: 14, gap: 8 },
  adviceHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  adviceLabel: { fontSize: 14, fontWeight: "700", textTransform: "uppercase" },
  adviceText: { fontSize: 18, lineHeight: 26, fontWeight: "600" },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, borderRadius: 12, borderWidth: 2 },
  deleteBtnText: { fontSize: 18, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  docBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 14, borderWidth: 2, width: "100%" },
  docBtnText: { fontSize: 18, fontWeight: "700" },
});
