import { Platform, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

export interface CaptureResult {
  base64: string;
  uri: string;
}

export async function launchNativeCamera(): Promise<CaptureResult | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== "granted") {
    Alert.alert(
      "Camera Permission",
      "Camera access is required. Please allow camera access in your device settings.",
      [{ text: "OK" }]
    );
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
    base64: true,
    allowsEditing: false,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  return { base64: asset.base64, uri: asset.uri };
}

export async function launchGallery(): Promise<CaptureResult | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
    base64: true,
    allowsEditing: false,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  if (!asset.base64) return null;
  return { base64: asset.base64, uri: asset.uri };
}

export function isWebPlatform(): boolean {
  return Platform.OS === "web";
}
