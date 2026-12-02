
import { Telegraf, Markup } from "telegraf";
import { createServer } from "node:http";

const BOT_TOKEN = process.env.BOT_TOKEN;
const SITE_URL = process.env.SITE_URL ||
  "https://timsahbey922-bit.github.io/PUBG-uc-free/";

if (!BOT_TOKEN) {
  throw new Error("BOT_TOKEN topilmadi!");
}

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
    [Markup.button.url("🌐 SAYTGA KIRISH", SITE_URL)],
    [Markup.button.url("🤝 HAMKOR", "https://t.me/xlnae")]
  ]));
});

// Render uchun HTTP port
const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("FREE UC SHADOW BOT IS RUNNING");
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("HTTP server ishga tushdi!");
});

bot.launch().then(() => {
  console.log("FREE UC SHADOW bot ishga tushdi!");
}).catch(console.error);

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
