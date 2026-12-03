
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

// TELEGRAM BOT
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

// HTTP SERVER
const server = createServer(async (req, res) => {
  const allowedOrigin = "https://timsahbey922-bit.github.io";

  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Vary", "Origin");

  const sendJson = (status, data) => {
    res.writeHead(status, {
      "Content-Type": "application/json"
    });
    res.end(JSON.stringify(data));
  };

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/plain"
    });
    return res.end("FREE UC SHADOW SERVER IS RUNNING");
  }

  // GOOGLE PROFILE
  if (req.url === "/api/profile" && req.method === "POST") {
    try {
      const authHeader = req.headers.authorization || "";
      const idToken = authHeader.startsWith("Bearer ")
        ? authHeader.slice(7)
        : "";

      if (!idToken) {
        return sendJson(401, {
          error: "Kirish talab qilinadi"
        });
      }

      const decoded = await admin.auth().verifyIdToken(idToken);

      const isOwner =
        !!process.env.OWNER_UID &&
        decoded.uid === process.env.OWNER_UID;

      const userRef = db.collection("players").doc(decoded.uid);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        await userRef.set({
          username:
            decoded.name ||
            decoded.email?.split("@")[0] ||
            "PLAYER",
          points: 0,
          rank: isOwner ? "OWNER" : "DEFAULT",
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      } else if (isOwner) {
        await userRef.update({
          rank: "OWNER"
        });
      }

      const profile = await userRef.get();

      return sendJson(200, {
        success: true,
        profile: profile.data()
      });

    } catch (error) {
      console.error("Google profile error:", error.message);

      return sendJson(401, {
        error: "Akkauntni tekshirishda xatolik"
      });
    }
  }
  // TELEGRAM AUTHENTICATION
  if (req.url === "/api/telegram-auth" && req.method === "POST") {
    try {
      let body = "";

      for await (const chunk of req) {
        body += chunk;

        if (body.length > 20000) {
          return sendJson(413, {
            error: "So'rov juda katta"
          });
        }
      }

      const { initData } = JSON.parse(body);

      if (typeof initData !== "string" || !initData) {
        throw new Error("Telegram ma'lumoti topilmadi");
      }

      const params = new URLSearchParams(initData);
      const receivedHash = params.get("hash");

      if (
        !receivedHash ||
        !/^[a-f0-9]{64}$/i.test(receivedHash)
      ) {
        throw new Error("Noto'g'ri Telegram imzosi");
      }

      const dataCheckString = [...params.entries()]
        .filter(([key]) => key !== "hash" && key !== "signature")
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join("\n");

      const secretKey = createHmac("sha256", "WebAppData")
        .update(BOT_TOKEN)
        .digest();

      const expectedHash = createHmac("sha256", secretKey)
        .update(dataCheckString)
        .digest("hex");

      const receivedBuffer = Buffer.from(receivedHash, "hex");
       const expectedBuffer = Buffer.from(expectedHash, "hex");

      if (!timingSafeEqual(receivedBuffer, expectedBuffer)) {
        throw new Error("Telegram imzosi tasdiqlanmadi");
      }

      const authDate = Number(params.get("auth_date"));
      const now = Math.floor(Date.now() / 1000);

      if (
        !authDate ||
        now - authDate > 86400 ||
        authDate > now + 60
      ) {
        throw new Error("Telegram sessiyasi eskirgan");
      }

      const telegramUser = JSON.parse(
        params.get("user") || "{}"
      );

      if (!telegramUser.id) {
        throw new Error("Telegram foydalanuvchisi topilmadi");
      }

      const uid = `tg_${telegramUser.id}`;

      const userRef = db.collection("players").doc(uid);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        await userRef.set({
          username:
            telegramUser.username ||
            telegramUser.first_name ||
            "PLAYER",
          points: 0,
          rank: "DEFAULT",
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }

      const customToken = await admin.auth().createCustomToken(uid, {
        telegramId: String(telegramUser.id)
      });

      return sendJson(200, {
        success: true,
        token: customToken
      });

    } catch (error) {
      console.error("Telegram auth error:", error.message);

      return sendJson(401, {
        error: "Telegram orqali kirish amalga oshmadi"
      });
    }
  }

  // UNKNOWN ROUTE
  res.writeHead(404, {
    "Content-Type": "text/plain"
  });
  res.end("Not found");
});

// RENDER PORT
server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("HTTP server ishga tushdi!");
});

// START BOT
console.log("Telegram bot ishga tushmoqda...");

bot.launch()
  .then(() => {
    console.log("FREE UC SHADOW bot muvaffaqiyatli ishga tushdi!");
  })
  .catch((error) => {
    console.error("BOT ISHGA TUSHMADI:", error);
  });

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
        
