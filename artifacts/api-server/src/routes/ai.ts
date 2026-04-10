import { Router, Request, Response } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();
const anthropic = new Anthropic();

router.post("/identify-pill", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) {
      res.status(400).json({ error: "Image required" });
      return;
    }

    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: image,
              },
            },
            {
              type: "text",
              text: "You are a medical AI. Identify this medicine/pill/tablet. If this is NOT a medicine image, respond with exactly: ERROR_NOT_MEDICINE. If it IS a medicine, respond in this exact JSON format only: {\"name\": \"Medicine Name\", \"howToTake\": \"Short instruction\"}. Keep howToTake under 20 words.",
            },
          ],
        },
      ],
    });

    const content = msg.content[0];
    if (content.type !== "text") {
      res.status(400).json({ error: "Invalid image" });
      return;
    }

    const text = content.text.trim();
    if (text.includes("ERROR_NOT_MEDICINE")) {
      res.status(422).json({ error: "Please scan a valid medicine" });
      return;
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(422).json({ error: "Could not identify medicine" });
      return;
    }

    const result = JSON.parse(jsonMatch[0]);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Pill identification failed");
    res.status(500).json({ error: "Failed to identify medicine" });
  }
});

router.post("/analyze-prescription", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) {
      res.status(400).json({ error: "Image required" });
      return;
    }

    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: image,
              },
            },
            {
              type: "text",
              text: "You are a medical OCR AI. Extract medicines from this prescription image. If NOT a prescription, return: {\"medicines\": [], \"rawText\": \"Not a prescription\"}. Otherwise return JSON: {\"medicines\": [{\"name\": \"MedicineName\", \"frequency\": 2, \"timing\": \"morning and evening\"}], \"rawText\": \"extracted text\"}. frequency is a number (times per day). Keep medicine names short.",
            },
          ],
        },
      ],
    });

    const content = msg.content[0];
    if (content.type !== "text") {
      res.status(400).json({ error: "Invalid image" });
      return;
    }

    const text = content.text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.json({ medicines: [], rawText: text });
      return;
    }

    const result = JSON.parse(jsonMatch[0]);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Prescription analysis failed");
    res.status(500).json({ error: "Failed to analyze prescription" });
  }
});

router.post("/analyze-report", async (req: Request, res: Response) => {
  try {
    const { image } = req.body;
    if (!image) {
      res.status(400).json({ error: "Image required" });
      return;
    }

    const msg = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 600,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: image,
              },
            },
            {
              type: "text",
              text: "You are a health report analyzer. Analyze this health report image and give brief, practical advice. If NOT a health report, return: {\"summary\": \"Not a valid health report\", \"advice\": \"Please upload a valid medical report\"}. Otherwise return JSON: {\"summary\": \"One line summary of findings\", \"advice\": \"2-3 short actionable pieces of advice\"}. Keep advice concise and practical. Example advice: 'High Sugar: Walk daily, avoid sweets. Drink 8 glasses of water.'",
            },
          ],
        },
      ],
    });

    const content = msg.content[0];
    if (content.type !== "text") {
      res.status(400).json({ error: "Invalid image" });
      return;
    }

    const text = content.text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.json({ summary: "Report analyzed", advice: text });
      return;
    }

    const result = JSON.parse(jsonMatch[0]);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Report analysis failed");
    res.status(500).json({ error: "Failed to analyze report" });
  }
});

export default router;
