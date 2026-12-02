
import { Telegraf, Markup } from "telegraf";
import { createServer } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
import admin from "firebase-admin";

const BOT_TOKEN = process.env.BOT_TOKEN;
const SITE_URL = process.env.SITE_URL ||
  "https://timsahbey922-bit.github.io/PUBG-uc-free/";

if (!BOT_TOKEN) {
  throw new Error("BOT_TOKEN topilmadi!");
}

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  throw new Error("Firebase kaliti topilmadi!");
}

const serviceAccount = JSON.parse(
  process.env.FIREBASE_SERVICE_ACCOUNT
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const bot = new Telegraf(BOT_TOKEN);

bot.start(async (ctx) => {
  const message = `
🔥 FREE UC | SHADOW

Assalomu alaykum, ${ctx.from.first_name || "o'yinchi"}!

Botimizga xush kelibsiz!

🎮 Saytimizda:
• Ball to'plang
• Ranklaringizni oshiring
• Maxsus imkoniyatlardan foydalaning

⚠️ ESLATMA:
Ballar virtual hisoblanadi. Ularni hamkorimiz orqali PUBG UC ga almashtirish imkoniyati mavjud.

🤝 Hamkor: @xlnae
`;

  await ctx.reply(message, Markup.inlineKeyboard([
    [Markup.button.webApp("🌐 SAYTGA KIRISH", SITE_URL)],
    [Markup.button.url("🤝 HAMKOR", "https://t.me/xlnae")]
  ]));
});

const server = createServer(async (req, res) => {
  const allowedOrigin = "https://timsahbey922-bit.github.io";

  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end("FREE UC SHADOW SERVER IS RUNNING");
  }

  if (req.url === "/api/profile" && req.method === "POST") {
    try {
      const authHeader = req.headers.authorization || "";
      const idToken = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7)
        : "";

      if (!idToken) {
        res.writeHead(401);
        return res.end(JSON.stringify({ error: "Kirish talab qilinadi" }));
      }

      const decoded = await admin.auth().verifyIdToken(idToken);
      const userRef = db.collection("players").doc(decoded.uid);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        await userRef.set({
          username: decoded.name || decoded.email?.split("@")[0] || "PLAYER",
          points: 0,
          rank: "DEFAULT",
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      const profile = await userRef.get();

      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        success: true,
        profile: profile.data()
      }));

    } catch (error) {
      console.error("Profile error:", error);
      res.writeHead(401, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ error: "Akkauntni tekshirishda xatolik" }));
    }
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("HTTP server ishga tushdi!");
});

bot.launch().then(() => {
  console.log("FREE UC SHADOW bot ishga tushdi!");
}).catch(console.error);

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
              
