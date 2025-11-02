import express from "express";
import cors from "cors";
import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Incoming webhook
app.post("/incoming", async (req, res) => {
  try {
    const { From, To, Body } = req.body;
    if (!From || !To || !Body) return res.status(400).send("Missing fields");
    console.log("📩 Incoming:", From, "->", To, ":", Body);

    // forward to Airtable webhook
    await axios.post(process.env.AIRTABLE_WEBHOOK_URL, {
      seller_phone: From,
      message: Body,
      direction: "inbound",
    });

    res.status(200).send("OK");
  } catch (err) {
    console.error("❌ Error:", err.message);
    res.status(500).send("Server error");
  }
});

// Outbound send
app.post("/sms-proxy", async (req, res) => {
  try {
    const { to, from, body } = req.body;
    if (!to || !from || !body) return res.status(400).json({ error: "Missing to/from/body" });

    const url = `https://api.textgrid.com/2010-04-01/Accounts/${process.env.ACCOUNT_SID}/Messages.json`;
    const data = new URLSearchParams({ From: from, To: to, Body: body });

    const response = await axios.post(url, data, {
      auth: { username: process.env.ACCOUNT_SID, password: process.env.AUTH_TOKEN },
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    console.log("✅ Sent:", to, body);
    res.json({ ok: true, data: response.data });
  } catch (err) {
    console.error("❌ Send error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get("/", (req, res) => res.send("✅ SMS Proxy live"));
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));