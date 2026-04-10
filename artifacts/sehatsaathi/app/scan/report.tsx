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

interface Finding {
  parameter: string;
  value: string;
  status: string;
  normalRange: string;
}

interface Result {
  summary: string;
  findings: Finding[];
  advice: string;
  alerts: string[];
  dietPlan: string;
  exercisePlan: string;
  tips: string;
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

function statusColor(status: string): string {
  const s = status?.toLowerCase() || "";
  if (s.includes("high") || s.includes("abnormal") || s.includes("critical")) return "#EF4444";
  if (s.includes("low")) return "#F59E0B";
  if (s.includes("normal") || s.includes("good")) return "#10B981";
  return "#6B7280";
}

export default function ScanReportScreen() {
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
      const res = await fetch(`${API_BASE}/ai/analyze-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!res.ok) throw new Error("Failed");
      const data: Result = await res.json();
      setResult(data);
      addActivity({
        type: "report",
        title: "Report Analyzed",
        subtitle: data.summary,
      });
    } catch {
      Alert.alert("Error", "Could not analyze report. Please try a clearer photo.");
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = () => {
    if (!result) return;
    const alertsText = result.alerts?.length ? `Alerts: ${result.alerts.join(". ")}.` : "";
    const findingsText = result.findings?.map((f) => `${f.parameter}: ${f.value}, ${f.status}.`).join(" ") || "";
    const text = `Report summary: ${result.summary}. ${alertsText} ${findingsText} ${result.advice ? "Advice: " + result.advice : ""} ${result.dietPlan ? "Diet: " + result.dietPlan : ""} ${result.exercisePlan ? "Exercise: " + result.exercisePlan : ""}`;
    setSpeaking(true);
    speakText(text);
    setTimeout(() => setSpeaking(false), 8000);
  };

  const hasAbnormal = result?.alerts && result.alerts.length > 0;
  const hasDietPlan = result?.dietPlan && result.dietPlan.trim().length > 5;
  const hasExercisePlan = result?.exercisePlan && result.exercisePlan.trim().length > 5;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: "#7C3AED", paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("scanReport")}</Text>
        {result && (
          <TouchableOpacity onPress={handleSpeak} style={styles.speakBtn}>
            <Feather name={speaking ? "volume-2" : "volume-1"} size={24} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}>
        {!image && !loading && (
          <View style={styles.placeholder}>
            <View style={[styles.iconCircle, { backgroundColor: "#EDE9FE" }]}>
              <Feather name="bar-chart-2" size={72} color="#7C3AED" />
            </View>
            <Text style={[styles.placeholderTitle, { color: colors.foreground }]}>Analyze Health Report</Text>
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              Upload or scan your blood test or any health report — AI gives simple, clear advice
            </Text>
          </View>
        )}

        {image && (
          <Image source={{ uri: image }} style={styles.previewImage} resizeMode="contain" />
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Analyzing report...</Text>
          </View>
        )}

        {result && (
          <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: "#7C3AED" }]}>
            <View style={styles.resultHeader}>
              <Feather name="check-circle" size={28} color={colors.success} />
              <Text style={[styles.resultTitle, { color: colors.success }]}>Report Analyzed</Text>
            </View>

            <View style={[styles.summaryBox, { backgroundColor: "#EDE9FE" }]}>
              <Text style={[styles.summaryLabel, { color: "#6D28D9" }]}>OVERALL SUMMARY</Text>
              <Text style={[styles.summaryText, { color: colors.foreground }]}>{result.summary}</Text>
            </View>

            {hasAbnormal && (
              <View style={[styles.alertBox, { backgroundColor: "#FEF2F2", borderColor: "#EF4444" }]}>
                <View style={styles.alertHeader}>
                  <Feather name="alert-triangle" size={18} color="#EF4444" />
                  <Text style={[styles.alertTitle, { color: "#EF4444" }]}>ALERTS</Text>
                </View>
                {result.alerts.map((a, i) => (
                  <Text key={i} style={[styles.alertItem, { color: "#7F1D1D" }]}>• {a}</Text>
                ))}
              </View>
            )}

            {result.findings && result.findings.length > 0 && (
              <View>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Test Results</Text>
                {result.findings.map((f, i) => (
                  <View key={i} style={[styles.findingRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <View style={styles.findingLeft}>
                      <Text style={[styles.findingParam, { color: colors.foreground }]}>{f.parameter}</Text>
                      <Text style={[styles.findingRange, { color: colors.mutedForeground }]}>Normal: {f.normalRange}</Text>
                    </View>
                    <View style={styles.findingRight}>
                      <Text style={[styles.findingValue, { color: colors.foreground }]}>{f.value}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: statusColor(f.status) + "20" }]}>
                        <Text style={[styles.statusText, { color: statusColor(f.status) }]}>{f.status}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {result.advice && (
              <View style={[styles.adviceBox, { backgroundColor: "#F0FDF4", borderColor: "#10B981" }]}>
                <View style={styles.adviceHeader}>
                  <Feather name="heart" size={16} color="#10B981" />
                  <Text style={[styles.adviceTitle, { color: "#065F46" }]}>HEALTH ADVICE</Text>
                </View>
                <Text style={[styles.adviceText, { color: colors.foreground }]}>{result.advice}</Text>
              </View>
            )}

            {hasDietPlan && (
              <View style={[styles.planBox, { backgroundColor: "#FFFBEB", borderColor: "#F59E0B" }]}>
                <View style={styles.planHeader}>
                  <Feather name="coffee" size={16} color="#D97706" />
                  <Text style={[styles.planTitle, { color: "#92400E" }]}>DIET PLAN</Text>
                </View>
                <Text style={[styles.planText, { color: colors.foreground }]}>{result.dietPlan}</Text>
              </View>
            )}

            {hasExercisePlan && (
              <View style={[styles.planBox, { backgroundColor: "#EFF6FF", borderColor: "#3B82F6" }]}>
                <View style={styles.planHeader}>
                  <Feather name="activity" size={16} color="#2563EB" />
                  <Text style={[styles.planTitle, { color: "#1D4ED8" }]}>EXERCISE TIPS</Text>
                </View>
                <Text style={[styles.planText, { color: colors.foreground }]}>{result.exercisePlan}</Text>
              </View>
            )}

            {result.tips && (
              <View style={[styles.planBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <View style={styles.planHeader}>
                  <Feather name="star" size={16} color="#7C3AED" />
                  <Text style={[styles.planTitle, { color: "#7C3AED" }]}>LIFESTYLE TIPS</Text>
                </View>
                <Text style={[styles.planText, { color: colors.foreground }]}>{result.tips}</Text>
              </View>
            )}

            <TouchableOpacity onPress={handleSpeak} style={[styles.speakFullBtn, { backgroundColor: "#7C3AED" }]}>
              <Feather name="volume-2" size={22} color="#fff" />
              <Text style={styles.speakFullBtnText}>Read Report Aloud</Text>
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
          <TouchableOpacity onPress={openCamera} style={[styles.actionBtn, { backgroundColor: "#7C3AED" }]}>
            <Feather name="camera" size={28} color="#fff" />
            <Text style={styles.actionBtnText}>{t("camera")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openGallery} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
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
  summaryBox: { borderRadius: 14, padding: 16, gap: 6 },
  summaryLabel: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  summaryText: { fontSize: 18, fontWeight: "600", lineHeight: 26 },
  alertBox: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 8 },
  alertHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  alertTitle: { fontSize: 13, fontWeight: "800", textTransform: "uppercase" },
  alertItem: { fontSize: 15, fontWeight: "600", lineHeight: 22 },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 8 },
  findingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8 },
  findingLeft: { flex: 1, gap: 2 },
  findingParam: { fontSize: 17, fontWeight: "700" },
  findingRange: { fontSize: 13 },
  findingRight: { alignItems: "flex-end", gap: 4 },
  findingValue: { fontSize: 17, fontWeight: "700" },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 13, fontWeight: "700" },
  adviceBox: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 8 },
  adviceHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  adviceTitle: { fontSize: 13, fontWeight: "800", textTransform: "uppercase" },
  adviceText: { fontSize: 16, fontWeight: "500", lineHeight: 24 },
  planBox: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 8 },
  planHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  planTitle: { fontSize: 13, fontWeight: "800", textTransform: "uppercase" },
  planText: { fontSize: 16, fontWeight: "500", lineHeight: 24 },
  speakFullBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 14 },
  speakFullBtnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  clearBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1 },
  clearBtnText: { fontSize: 16, fontWeight: "600" },
  btnRow: { flexDirection: "row", gap: 14, width: "100%" },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 20, borderRadius: 16 },
  actionBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
