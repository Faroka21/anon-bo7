require('dotenv').config();

const TelegramBot = require('node-telegram-bot-api');

const bot =new TelegramBot(process.env.BOT_TOKEN, { polling: true });

bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, 'ربات در حال کار است.');
});

const users = {};  // userId => { targetId, blockedIds: [], language, chatting }

const LANGS = {
  fa: {
    start: "لطفاً زبان خود را انتخاب کنید:",
    link: (id) => `این لینک ناشناس شماست:
\n\nhttps://t.me/${process.env.NenasrawBot}?start=${id}`,
    sendAnonymous: "پیام ناشناس خود را بفرستید.",
    startedChat: (name) =>` سلام ${name} خوبی؟`,
    ongoingChat: (name) =>` شما در حال گفتگو با ${name} هستید.`,
    messageSent: "✅ پیامت فرستاده شد.",
    ended: "گفتگو پایان یافت.",
    blocked: "شخص مقابل شما را بلاک کرده است.",
    youBlocked: "شما این فرد را بلاک کردید.",
    btn_reply: "📩 پاسخ",
    btn_end: "❌ کۆتایی بدە",
    btn_block: "🚫 بلاک",
  },
  ku: {
    start: "تکایە زمانەکەت هەلبژێرە:",
    link: (id) => `ئەمە لینکی نەناسراوی تۆیە:
\n\nhttps://t.me/${process.env.BOT_USERNAME}?start=${id}`,
    sendAnonymous: "پەیامی نەناسراوی خۆت بنێره.",
    startedChat: (name) => `سڵاو ${name} باشی ؟`,
    ongoingChat: (name) =>` تۆ لە گفتوگۆیەک  لەگەڵ ${name} دای.`,
    messageSent: "✅ پەیامەکەت نێردرا.",
    ended: "گفتوگۆ کۆتایی هات.",
    blocked: "ئەو کەسە تۆ بلاک کردووە.",
    youBlocked: "تۆ ئەم کەسە بلاک کردووە.",
    btn_reply: "📩 وەڵام بدە",
    btn_end: "❌ کۆتایی بدە",
    btn_block: "🚫 بلاک",
  }
};

// Start command
bot.onText(/\/start(?: (.+))?/, (msg, match) => {
  const chatId = msg.chat.id;
  const from = msg.from;
  const targetId = match[1];

  if (!users[chatId]) {
    users[chatId] = { blockedIds: [], chatting: null };
  }

  if (!users[chatId].language) {
    return bot.sendMessage(chatId, "🌍 لطفاً زبان خود را انتخاب کنید:", {
      reply_markup: {
        keyboard: [
          [{ text: "🇮🇷 فارسی" }, { text: "🧿 کوردی" }]
        ],
        resize_keyboard: true,
        one_time_keyboard: true
      }
    });
  }

  const lang = users[chatId].language;
  const L = LANGS[lang];

  if (targetId) {
    if (users[chatId].blockedIds.includes(targetId)) {
      return bot.sendMessage(chatId, L.youBlocked);
    }

    users[chatId].chatting = targetId;
    const targetName =` User ${targetId}`;
    const firstTime = !users[chatId].hasChatted;

    bot.sendMessage(chatId, firstTime ? L.startedChat(targetName) : L.ongoingChat(targetName));
    users[chatId].hasChatted = true;
  } else {
    bot.sendMessage(chatId,`${L.link(chatId)}`);
  }
});

// دریافت انتخاب زبان
bot.on("message", (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;

  if (!users[chatId]) return;

  if (!users[chatId].language) {
    if (text === "🇮🇷 فارسی") users[chatId].language = "fa";
    else if (text === "🧿 کوردی") users[chatId].language = "ku";
    else return;

    const lang = users[chatId].language;
    const L = LANGS[lang];
    return bot.sendMessage(chatId, `${L.link(chatId)}`);
  }

  const lang = users[chatId].language;
  const L = LANGS[lang];

  // کنترل دکمه‌های پاسخ، پایان، بلاک
  if (msg.reply_to_message && msg.reply_to_message.text?.includes("📩")) {
    const fromId = chatId;
    const toId = users[fromId]?.chatting;

    if (!toId || users[toId]?.blockedIds?.includes(fromId)) {
      return bot.sendMessage(fromId, L.blocked);
    }

    bot.sendMessage(toId, `📩 ${msg.text}`, {
      reply_markup: {
        inline_keyboard: [[
          { text: L.btn_reply, callback_data: `reply_${fromId}` },
          { text: L.btn_end, callback_data: `end_${fromId}` },
          { text: L.btn_block, callback_data: `block_${fromId}` }
        ]]
      }
    });

    return bot.sendMessage(fromId, L.messageSent);
  }

  const sender = users[chatId];
  const targetId = sender?.chatting;

  if (targetId && !users[chatId].blockedIds.includes(targetId)) {
    bot.sendMessage(targetId, `📩 ${text}`, {
	reply_markup: {
         inline_keyboard: [[
          { text: L.btn_reply, callback_data:` reply_${chatId} `},
          { text: L.btn_end, callback_data: `end_${chatId}` },
          { text: L.btn_block, callback_data: `block_${chatId}` }
        ]]
      }
    });

    bot.sendMessage(chatId, L.messageSent);
  }
});

// دکمه‌ها (callback buttons)
bot.on("callback_query", (query) => {
  const data = query.data;
  const fromId = query.from.id;

  const [action, targetId] = data.split("_");

  const lang = users[fromId]?.language || "fa";
  const L = LANGS[lang];

 switch (action) {
  case "reply":
    users[fromId].chatting = targetId;
    bot.sendMessage(fromId, `${L.ongoingChat(`User ${targetid}`)}\n✍️ پەیامەکەت بنووسە.`);
    break;

    case "end":
      users[fromId].chatting = null;
      bot.sendMessage(fromId, L.ended);
      break;

    case "block":
      if (!users[fromId].blockedIds.includes(targetId)) {
        users[fromId].blockedIds.push(targetId);
      }
      users[fromId].chatting = null;
      bot.sendMessage(fromId, L.ended + " 🚫");
      break;
  }

  bot.answerCallbackQuery(query.id);
});