import { Telegraf } from 'telegraf';
import cron from 'node-cron';
import fs from 'fs-extra';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url'; 
const __filename = fileURLToPath(import.meta.url); 
const __dirname = path.dirname(__filename);
dotenv.config();

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = String(process.env.ADMIN_ID || '');
const TZ = process.env.TZ || 'Asia/Tashkent';

if (!BOT_TOKEN) {
  console.error('Error: .env ichida BOT_TOKEN kerak.');
  process.exit(1);
}

const SUB_FILE = path.join(__dirname, 'subscribers.json');
const MSG_FILE = path.join(__dirname, 'messages.json');

const bot = new Telegraf(BOT_TOKEN);

// ✅ Default 50+ motivatsion gaplar
function createDefaultMessages() {
  const texts = [
    { text: "Bugun boshlash uchun eng yaxshi kun!", type: "short" },
    { text: "Harakat qilmasangiz, hech narsa o'zgarmaydi.", type: "quote" },
    { text: "Kichik qadamlar ham katta natijaga olib keladi.", type: "action" },
    { text: "Hech qachon taslim bo'lmang — davom eting.", type: "affirmation" },
    { text: "Siz bunga qodirsiz!", type: "short" },
    { text: "Bugungi sabr ertangi muvaffaqiyatni olib keladi.", type: "quote" },
    { text: "Muvaffaqiyat kichik qadamlardan boshlanadi.", type: "short" },
    { text: "Qo'rqmang, urinib ko'ring.", type: "short" },
    { text: "Har bir muvaffaqiyatsizlik yangi saboqdir.", type: "reflection" },
    { text: "O'zingizga ishonishni boshlang.", type: "affirmation" },
    { text: "O'zgarish sizdan boshlanadi — bugun bir narsa o'zgartiring.", type: "action" },
    { text: "Har kuni biroz yaxshiroq bo'ling.", type: "short" },
    { text: "Har qanday katta daraxt bir urug'dan boshlanadi.", type: "short" },
    { text: "Baxtli bo'lish — tanlovdir.", type: "reflection" },
    { text: "O'z vaqtingizni qadrlang — har daqiqa muhim.", type: "short" },
    { text: "Sabr — kuchning kaliti.", type: "short" },
    { text: "Orzularingiz uchun ishlang, boshqalarnikini emas.", type: "quote" },
    { text: "Muvaffaqiyat — har kuni qayta harakat qilish.", type: "quote" },
    { text: "Yaxshi kunlar keladi, sabr qiling.", type: "reflection" },
    { text: "Orqaga emas, oldinga qadam tashlang.", type: "action" },
    { text: "Bir qaror hayotingizni o'zgartirishi mumkin.", type: "short" },
    { text: "Hech qachon o'z orzularingizni unutmay qo'ymang.", type: "affirmation" },
    { text: "Harakat qilgan inson hech qachon yutqazmaydi.", type: "quote" },
    { text: "O'zingizga ishonish — yarim yo'lni bosib o'tishdir.", type: "affirmation" },
    { text: "Xatolardan qo'rqmang — ular sizni o'stiradi.", type: "reflection" },
    { text: "Bugun qilingan mehnat — ertangi omad.", type: "short" },
    { text: "O'zingizni yengsangiz, hamma narsani yengasiz.", type: "affirmation" },
    { text: "Baxt sizning ichingizda — uni toping.", type: "short" },
    { text: "Hech qachon boshlash uchun kech emas.", type: "short" },
    { text: "Shunchaki davom eting — harakat sizga natija beradi.", type: "action" },
    { text: "Siz — o'zingizning eng katta imkoniyatingizsiz.", type: "affirmation" },
    { text: "Reja tuzing, keyin birinchi kichik qadamni qo'ying.", type: "action" },
    { text: "Fikrlaringizni pozitivga burish — kundalik odat.", type: "reflection" },
    { text: "Boshqalar qanday fikrda bo'lishidan qat'iy nazar, ishlang.", type: "quote" },
    { text: "Orzularni yozing va har kuni bir kichik amaliy ish bajaring.", type: "action" },
    { text: "Kichik g'alabalar ham nishonlanishi kerak.", type: "short" },
    { text: "Bugun nimani boshlaysiz? — Birinchi qadamni qo'ying.", type: "call-to-action" }
  ];
  const now = Date.now();
  return texts.map((t, i) => ({ id: now + i, text: t.text, type: t.type }));
}

// 📂 JSON fayllar
async function loadJSON(filePath, defaultValue) {
  try {
    const exists = await fs.pathExists(filePath);
    if (!exists) {
      await fs.writeJson(filePath, defaultValue, { spaces: 2 });
      return defaultValue;
    }
    return await fs.readJson(filePath);
  } catch (e) {
    console.error(`Fayl o'qishda xatolik: ${filePath}`, e);
    return defaultValue;
  }
}
async function saveJSON(filePath, obj) {
  try {
    await fs.writeJson(filePath, obj, { spaces: 2 });
  } catch (e) {
    console.error(`Fayl yozishda xatolik: ${filePath}`, e);
  }
}

// 🔔 Subscribers va messages
let subscribersMap = new Map();
let messages = [];

async function initStorage() {
  const subData = await loadJSON(SUB_FILE, { users: [] });
  subscribersMap = new Map((subData.users || []).map(u => [String(u.id), u]));

  const msgData = await loadJSON(MSG_FILE, { messages: createDefaultMessages() });
  messages = Array.isArray(msgData.messages) ? msgData.messages : createDefaultMessages();
  await saveJSON(MSG_FILE, { messages });
}

await initStorage();

// ⚡️ Helperlar
function getRandomMessage() {
  if (messages.length === 0) return null;
  return messages[Math.floor(Math.random() * messages.length)];
}
function inferType(text) {
  if (!text) return 'short';
  if (text.length < 40) return 'short';
  if (text.includes('?')) return 'reflection';
  if (text.includes('!')) return 'call-to-action';
  if (text.split(' ').length > 12) return 'quote';
  return 'affirmation';
}
async function saveSubscribersToFile() {
  await saveJSON(SUB_FILE, { users: Array.from(subscribersMap.values()) });
}
async function saveMessagesToFile() {
  await saveJSON(MSG_FILE, { messages });
}
async function broadcastMessageToAll(text) {
  const arr = Array.from(subscribersMap.keys());
  let sent = 0;
  for (const uid of arr) {
    try {
      await bot.telegram.sendMessage(uid, text);
      sent++;
    } catch (e) {
      console.error(`Foydalanuvchiga yuborib bo'lmadi (${uid}):`, e.description || e.message || e);
      subscribersMap.delete(uid);
    }
  }
  await saveSubscribersToFile();
  return sent;
}

// 🟢 Commands
bot.start(async (ctx) => {
  const id = String(ctx.from.id);
  if (!subscribersMap.has(id)) {
    const user = {
      id,
      username: ctx.from.username || '',
      first_name: ctx.from.first_name || '',
      last_name: ctx.from.last_name || ''
    };
    subscribersMap.set(id, user);
    await saveSubscribersToFile();
  }
  const m = getRandomMessage();
  await ctx.reply(`Salom, ${ctx.from.first_name || ''}!\nDarhol motivatsiya:\n💡 ${m?.text}`);
});

bot.command('stop', async (ctx) => {
  const id = String(ctx.from.id);
  if (subscribersMap.has(id)) {
    subscribersMap.delete(id);
    await saveSubscribersToFile();
    await ctx.reply('Siz obunadan muvaffaqiyatli o‘chirildingiz.');
  }
});

bot.command('about', async (ctx) => {
  await ctx.reply('Bot sizga 07:00, 13:00, 19:00 va 00:00 da tasodifiy motivatsion gap yuboradi. Admin: /helpadmin');
});

function isAdmin(ctx) {
  return String(ctx.from?.id) === ADMIN_ID;
}

bot.command('helpadmin', async (ctx) => {
  if (!isAdmin(ctx)) return;
  await ctx.reply([
    '/list — barcha gaplar',
    '/add <matn> — yangi gap qo‘shish',
    '/del <raqam> — gapni o‘chirish',
    '/send [raqam] — gapni yuborish',
    '/broadcast <matn> — admin matni',
    '/stats — obunachilar soni',
    '/subabout — obunachilar haqida ma\'lumot'
  ].join('\n'));
});

bot.command('list', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const lines = messages.map((m, i) => `${i + 1}) [${m.type}] ${m.text}`);
  await ctx.reply(lines.join('\n').slice(0, 3900));
});

bot.command('add', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const text = ctx.message.text.replace('/add', '').trim();
  if (!text) return ctx.reply('❗️ /add <matn>');
  const newMsg = { id: Date.now(), text, type: inferType(text) };
  messages.push(newMsg);
  await saveMessagesToFile();
  await ctx.reply(`✅ Qo‘shildi:\n${text}`);
});

bot.command('del', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const idx = parseInt(ctx.message.text.split(' ')[1], 10);
  if (isNaN(idx) || idx < 1 || idx > messages.length) return ctx.reply('❌ Noto‘g‘ri raqam.');
  const removed = messages.splice(idx - 1, 1);
  await saveMessagesToFile();
  await ctx.reply(`🗑 O‘chirildi:\n${removed[0].text}`);
});

bot.command('send', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const idx = parseInt(ctx.message.text.split(' ')[1], 10);
  const msgObj = !isNaN(idx) ? messages[idx - 1] : getRandomMessage();
  if (!msgObj) return ctx.reply('❗️ Xabar topilmadi.');
  const sent = await broadcastMessageToAll(`💡 ${msgObj.text}`);
  await ctx.reply(`📤 Yuborildi: ${sent} ta foydalanuvchiga`);
});

bot.command('broadcast', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const text = ctx.message.text.replace('/broadcast', '').trim();
  if (!text) return ctx.reply('❗️ /broadcast <matn>');
  const sent = await broadcastMessageToAll(`📣 Admin: ${text}`);
  await ctx.reply(`📤 Broadcast yuborildi: ${sent} ta foydalanuvchiga`);
});

bot.command('stats', async (ctx) => {
  if (!isAdmin(ctx)) return;
  await ctx.reply(`📊 Obunachilar: ${subscribersMap.size}\nXabarlar: ${messages.length}`);
});

bot.command('subabout', async (ctx) => {
  if (!isAdmin(ctx)) return;

  const users = Array.from(subscribersMap.values());
  if (users.length === 0) {
    return ctx.reply("📭 Hozircha obunachilar yo‘q.");
  }

  let text = `📋 Obunachilar haqida ma'lumot (${users.length} ta):\n\n`;

  text += users.map((u, i) =>
    `${i + 1}) ID: ${u.id}\n   Username: ${u.username ? '@' + u.username : '—'}\n   Ism: ${u.first_name} ${u.last_name || ''}\n`
  ).join("\n");
  const CHUNK = 3800;
  let buffer = '';
  for (const line of text.split("\n")) {
    if ((buffer + line + '\n').length > CHUNK) {
      await ctx.reply(buffer);
      buffer = '';
    }
    buffer += line + '\n';
  }
  if (buffer) await ctx.reply(buffer);
});

cron.schedule('0 7 * * *', async () => {
  const m = getRandomMessage();
  if (m) await broadcastMessageToAll(`⏰ 07:00\n💡 ${m.text}`);
}, { timezone: TZ });

cron.schedule('0 13 * * *', async () => {
  const m = getRandomMessage();
  if (m) await broadcastMessageToAll(`⏰ 13:00\n💡 ${m.text}`);
}, { timezone: TZ });

cron.schedule('0 19 * * *', async () => {
  const m = getRandomMessage();
  if (m) await broadcastMessageToAll(`⏰ 19:00\n💡 ${m.text}`);
}, { timezone: TZ });

cron.schedule('0 0 * * *', async () => {
  const m = getRandomMessage();
  if (m) await broadcastMessageToAll(`⏰ 00:00\n💡 ${m.text}`);
}, { timezone: TZ });

// 🚀 Botni ishga tushirish
bot.launch().then(() => console.log('✅ Bot ishga tushdi.'));
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));