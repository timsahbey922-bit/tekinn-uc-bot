
import { Telegraf, Markup } from "telegraf";

const BOT_TOKEN = process.env.BOT_TOKEN;
const SITE_URL = process.env.SITE_URL || "https://timsahbey922-bit.github.io/PUBG-uc-free/";

if (!BOT_TOKEN) {
  throw new Error("BOT_TOKEN Render Environment Variables ichida topilmadi!");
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

  await ctx.reply(
    message,
    Markup.inlineKeyboard([
      [Markup.button.url("🌐 SAYTGA KIRISH", SITE_URL)],
      [Markup.button.url("🤝 HAMKOR BILAN BOG'LANISH", "https://t.me/xlnae")]
    ])
  );
});

bot.catch((err) => {
  console.error("Bot xatosi:", err);
});

bot.launch()
  .then(() => console.log("FREE UC SHADOW bot ishga tushdi!"))
  .catch((err) => console.error("Ishga tushirish xatosi:", err));

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
