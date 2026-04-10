import { Router, Request, Response } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

function getAnthropicClient() {
  const baseURL = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"];
  if (baseURL && apiKey) {
    return new Anthropic({ apiKey, baseURL });
  }
  return new Anthropic();
}

router.post("/identify-pill", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) { res.status(400).json({ error: "Image required" }); return; }

    const anthropic = getAnthropicClient();
    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1200,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          {
            type: "text",
            text: `You are a medical AI expert. Look at this image carefully.

If this is NOT a medicine/pill/tablet/capsule image, respond exactly: ERROR_NOT_MEDICINE

If it IS a medicine, provide detailed information in this exact JSON format:
{
  "name": "Full medicine name with strength (e.g. Paracetamol 500mg)",
  "howToTake": "e.g. Take 1 tablet with water after meals",
  "usedFor": "What condition/disease this medicine treats (1-2 sentences)",
  "sideEffects": "Common side effects (1-2 short points)",
  "warning": "Important caution or warning (1 short sentence)",
  "dosageInfo": "Standard dosage guidance"
}
Keep all values concise and practical. No theory, just essential facts.`
          }
        ]
      }]
    });

    const content = msg.content[0];
    if (content.type !== "text") { res.status(400).json({ error: "Invalid image" }); return; }
    const text = content.text.trim();
    if (text.includes("ERROR_NOT_MEDICINE")) {
      res.status(422).json({ error: "Please scan a valid medicine" });
      return;
    }
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) { res.status(422).json({ error: "Could not identify medicine" }); return; }
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    req.log.error({ err }, "Pill identification failed");
    res.status(500).json({ error: "Failed to identify medicine" });
  }
});

router.post("/analyze-prescription", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) { res.status(400).json({ error: "Image required" }); return; }

    const anthropic = getAnthropicClient();
    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          {
            type: "text",
            text: `You are a medical prescription reading AI. Carefully read this prescription image, including handwritten text.

If this is NOT a prescription, return: {"medicines": [], "rawText": "Not a valid prescription", "doctorNote": ""}

If it IS a prescription, extract ALL medicines and return JSON:
{
  "medicines": [
    {
      "name": "Medicine Name with strength",
      "frequency": 2,
      "timing": "morning and evening after meals",
      "duration": "7 days",
      "usedFor": "What this medicine treats",
      "howToTake": "Specific instructions from prescription",
      "totalDoses": 14,
      "notes": "Any special instructions"
    }
  ],
  "rawText": "Full text extracted from prescription",
  "doctorNote": "Any general doctor instructions"
}

Rules:
- frequency = number of times per day (integer)
- Read handwriting carefully
- Extract every medicine listed
- totalDoses = frequency × duration days (estimate if needed)
- Keep all text concise`
          }
        ]
      }]
    });

    const content = msg.content[0];
    if (content.type !== "text") { res.status(400).json({ error: "Invalid image" }); return; }
    const text = content.text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) { res.json({ medicines: [], rawText: text, doctorNote: "" }); return; }
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    req.log.error({ err }, "Prescription analysis failed");
    res.status(500).json({ error: "Failed to analyze prescription" });
  }
});

router.post("/analyze-report", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) { res.status(400).json({ error: "Image required" }); return; }

    const anthropic = getAnthropicClient();
    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 2000,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          {
            type: "text",
            text: `You are a health report analysis AI for elderly patients. Read this health report image carefully.

If this is NOT a health report, return:
{"summary": "Not a valid health report", "findings": [], "advice": "Please upload a valid medical report", "dietPlan": "", "exercisePlan": "", "alerts": []}

If it IS a health report, analyze and return JSON:
{
  "summary": "One clear sentence summary of overall health status",
  "findings": [
    {"parameter": "Blood Sugar", "value": "180 mg/dL", "status": "High", "normalRange": "70-110 mg/dL"}
  ],
  "advice": "2-3 short practical health tips based on findings",
  "alerts": ["List any critical or out-of-range values as warnings"],
  "dietPlan": "If any value is abnormal (sugar/cholesterol/BP etc), give 3-4 specific diet tips. e.g. 'Avoid sweets, rice. Eat more vegetables, whole grains.'",
  "exercisePlan": "If any value is abnormal, give 2-3 simple exercise tips suitable for elderly. e.g. '30-minute walk daily, light yoga.'",
  "tips": "2-3 general lifestyle tips"
}

Focus on: blood sugar, hemoglobin, cholesterol, BP, kidney function, liver function.
Be specific — if sugar is low, say 'Low Sugar: Eat small meals every 2 hours, carry glucose tablets.'
Keep everything short and actionable. No medical jargon.`
          }
        ]
      }]
    });

    const content = msg.content[0];
    if (content.type !== "text") { res.status(400).json({ error: "Invalid image" }); return; }
    const text = content.text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) { res.json({ summary: "Report analyzed", findings: [], advice: text, dietPlan: "", exercisePlan: "", alerts: [], tips: "" }); return; }
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    req.log.error({ err }, "Report analysis failed");
    res.status(500).json({ error: "Failed to analyze report" });
  }
});

export default router;
