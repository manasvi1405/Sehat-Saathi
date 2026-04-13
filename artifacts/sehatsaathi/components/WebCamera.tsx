import React, { useRef, useEffect, useState } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, Modal,
  ActivityIndicator, Platform
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface WebCameraProps {
  visible: boolean;
  onCapture: (base64: string, uri: string) => void;
  onClose: () => void;
}

export default function WebCamera({ visible, onCapture, onClose }: WebCameraProps) {
  const colors = useColors();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");

  useEffect(() => {
    if (visible && Platform.OS === "web") {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [visible, facingMode]);

  const startCamera = async () => {
    stopCamera();
    setLoading(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setLoading(false);
    } catch (err: any) {
      setLoading(false);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setError("Camera access denied.\nPlease allow camera in your browser settings and try again.");
      } else if (err.name === "NotFoundError") {
        setError("No camera found on your device.");
      } else {
        setError(`Camera error: ${err.message}`);
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
    stopCamera();
    onCapture(base64, dataUrl);
    onClose();
  };

  const flipCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  if (Platform.OS !== "web") return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: "#000" }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleClose} style={styles.topBtn}>
            <Feather name="x" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Take Photo</Text>
          <TouchableOpacity onPress={flipCamera} style={styles.topBtn}>
            <Feather name="refresh-cw" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.videoContainer}>
          {loading && (
            <View style={styles.centerOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.statusText}>Starting camera...</Text>
            </View>
          )}
          {error && (
            <View style={styles.centerOverlay}>
              <Feather name="camera-off" size={56} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={startCamera} style={styles.retryBtn}>
                <Text style={styles.retryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          )}
          {/* @ts-ignore — web-only video element */}
          <video
            ref={videoRef}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: loading || error ? "none" : "block" }}
            autoPlay
            playsInline
            muted
          />
          {/* @ts-ignore — web-only canvas */}
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </View>

        {!error && !loading && (
          <View style={styles.bottomBar}>
            <View style={{ width: 60 }} />
            <TouchableOpacity onPress={capturePhoto} style={styles.captureBtn}>
              <View style={styles.captureInner} />
            </TouchableOpacity>
            <View style={{ width: 60 }} />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "#000",
  },
  topBtn: { padding: 8 },
  topTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  videoContainer: {
    flex: 1,
    backgroundColor: "#111",
    position: "relative",
    overflow: "hidden",
  },
  centerOverlay: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 32,
  },
  statusText: { color: "#fff", fontSize: 16 },
  errorText: { color: "#FCA5A5", fontSize: 16, textAlign: "center", lineHeight: 24 },
  retryBtn: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  retryText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 32,
    paddingHorizontal: 40,
    backgroundColor: "#000",
  },
  captureBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  captureInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#fff",
  },
});
