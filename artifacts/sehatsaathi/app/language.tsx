import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useLanguage, Language } from "@/context/LanguageContext";

const LANGUAGES: { code: Language; label: string; native: string; flag: string }[] = [
  { code: "en", label: "English", native: "English", flag: "🇺🇸" },
  { code: "hi", label: "Hindi", native: "हिंदी", flag: "🇮🇳" },
  { code: "mr", label: "Marathi", native: "मराठी", flag: "🇮🇳" },
  { code: "ta", label: "Tamil", native: "தமிழ்", flag: "🇮🇳" },
  { code: "bn", label: "Bengali", native: "বাংলা", flag: "🇮🇳" },
];

export default function LanguageScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t } = useLanguage();

  const handleSelect = async (lang: Language) => {
    await setLanguage(lang);
    router.replace("/login");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Platform.OS === "web" ? 67 : insets.top + 20,
            backgroundColor: colors.primary,
          },
        ]}
      >
        <Text style={styles.title}>{t("selectLanguage")}</Text>
        <Text style={styles.subtitle}>{t("chooseLanguage")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.code}
            onPress={() => handleSelect(lang.code)}
            style={[
              styles.langBtn,
              {
                backgroundColor: language === lang.code ? colors.primary : colors.card,
                borderColor: language === lang.code ? colors.primary : colors.border,
              },
            ]}
            activeOpacity={0.8}
          >
            <Text style={styles.flag}>{lang.flag}</Text>
            <View style={styles.langText}>
              <Text
                style={[
                  styles.langLabel,
                  { color: language === lang.code ? colors.primaryForeground : colors.foreground },
                ]}
              >
                {lang.native}
              </Text>
              <Text
                style={[
                  styles.langSub,
                  { color: language === lang.code ? "rgba(255,255,255,0.7)" : colors.mutedForeground },
                ]}
              >
                {lang.label}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingBottom: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 18,
    color: "rgba(255,255,255,0.8)",
  },
  list: {
    padding: 24,
    gap: 14,
  },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    borderWidth: 2,
    gap: 16,
    minHeight: 80,
  },
  flag: {
    fontSize: 36,
  },
  langText: {
    flex: 1,
    gap: 4,
  },
  langLabel: {
    fontSize: 22,
    fontWeight: "700",
  },
  langSub: {
    fontSize: 16,
  },
});
