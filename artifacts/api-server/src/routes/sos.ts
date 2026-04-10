import { Router, Request, Response } from "express";
import twilio from "twilio";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    const { contacts, message, userName } = req.body;

    if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
      res.status(400).json({ error: "No emergency contacts provided" });
      return;
    }

    const accountSid = process.env["TWILIO_ACCOUNT_SID"];
    const authToken = process.env["TWILIO_AUTH_TOKEN"];
    const fromPhone = process.env["TWILIO_PHONE_NUMBER"];

    if (!accountSid || !authToken || !fromPhone) {
      req.log.error("Twilio credentials not configured");
      res.status(500).json({ error: "SMS service not configured" });
      return;
    }

    const client = twilio(accountSid, authToken);
    const results = await Promise.allSettled(
      contacts.map((toPhone: string) =>
        client.messages.create({
          body: message,
          from: fromPhone,
          to: toPhone,
        })
      )
    );

    const succeeded = results.filter((r) => r.status === "fulfilled").length;
    req.log.info({ succeeded, total: contacts.length }, "SOS messages sent");

    res.json({
      success: true,
      sent: succeeded,
      total: contacts.length,
    });
  } catch (err) {
    req.log.error({ err }, "SOS send failed");
    res.status(500).json({ error: "Failed to send SOS" });
  }
});

export default router;
