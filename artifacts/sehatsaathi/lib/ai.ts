const AI_API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export interface PillIdentifyResult {
  name: string;
  howToTake: string;
}

export interface PrescriptionResult {
  medicines: Array<{
    name: string;
    frequency: number;
    timing: string;
  }>;
  rawText: string;
}

export interface ReportResult {
  advice: string;
  summary: string;
}

export async function identifyPill(base64Image: string): Promise<PillIdentifyResult> {
  const response = await fetch(`${AI_API_BASE}/ai/identify-pill`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: base64Image }),
  });
  if (!response.ok) throw new Error("Failed to identify pill");
  return response.json();
}

export async function analyzePrescription(base64Image: string): Promise<PrescriptionResult> {
  const response = await fetch(`${AI_API_BASE}/ai/analyze-prescription`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: base64Image }),
  });
  if (!response.ok) throw new Error("Failed to analyze prescription");
  return response.json();
}

export async function analyzeReport(base64Image: string): Promise<ReportResult> {
  const response = await fetch(`${AI_API_BASE}/ai/analyze-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: base64Image }),
  });
  if (!response.ok) throw new Error("Failed to analyze report");
  return response.json();
}
