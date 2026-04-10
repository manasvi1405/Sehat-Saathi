import { Router, Request, Response } from "express";
import twilio from "twilio";

const router = Router();

const otpStore = new Map<string, { otp: string; expiresAt: number }>();

router.post("/send-otp", async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      res.status(400).json({ error: "Phone number required" });
      return;
    }

    const otp = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    otpStore.set(phone, { otp, expiresAt });

    const accountSid = process.env["TWILIO_ACCOUNT_SID"];
    const authToken = process.env["TWILIO_AUTH_TOKEN"];
    const fromPhone = process.env["TWILIO_PHONE_NUMBER"];

    if (accountSid && authToken && fromPhone) {
      try {
        const client = twilio(accountSid, authToken);
        await client.messages.create({
          body: `Your SehatSaathi OTP is: ${otp}. Valid for 10 minutes.`,
          from: fromPhone,
          to: phone,
        });
        req.log.info({ phone }, "OTP sent via Twilio");
      } catch (twilioErr) {
        req.log.error({ twilioErr }, "Twilio OTP send failed, using demo mode");
      }
    }

    res.json({ success: true, token: Buffer.from(phone).toString("base64") });
  } catch (err) {
    req.log.error({ err }, "Send OTP failed");
    res.status(500).json({ error: "Failed to send OTP" });
  }
});

router.post("/verify-otp", async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      res.status(400).json({ error: "Phone and OTP required" });
      return;
    }

    const stored = otpStore.get(phone);
    if (!stored) {
      res.json({ success: false, message: "OTP not found or expired" });
      return;
    }

    if (Date.now() > stored.expiresAt) {
      otpStore.delete(phone);
      res.json({ success: false, message: "OTP expired" });
      return;
    }

    if (stored.otp !== otp) {
      res.json({ success: false, message: "Invalid OTP" });
      return;
    }

    otpStore.delete(phone);
    req.log.info({ phone }, "OTP verified successfully");
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Verify OTP failed");
    res.status(500).json({ error: "Verification failed" });
  }
});

export default router;
