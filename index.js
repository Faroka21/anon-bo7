const TelegramBot = require('node-telegram-bot-api');
require(`dotenv`).config();
const token = '7282730352:AAHi0rcVWLFn_RU30bO3i42n6dTiMCbvmw8';
const bot = new TelegramBot(token, { polling: true });

bot.on("polling_error", (err) => console.log(err));
bot.on("polling_error", (err) => console.error("polling error:",err));
const users = {};

bot.onText(/\/start(?: (.+))?/, (msg, match) => {
  const chatId = msg.chat.id;
  const fromUser = msg.from;

  const targetId = match[1];
  if (targetId) {
    bot.sendMessage(chatId, 'پەیامی نەناسراوی خۆت بنێره');
    users[chatId] = { sendingTo: targetId };
  } else {
    bot.sendMessage(chatId,` سڵاو ${fromUser.first_name}!\nئەمە لینکی نەناسراوی توه:\n\nt.me/NenasrawBot?start=${chatId}\n\nبۆ هاوڕێکانتی بنێرە تا پەیامی نەناسراوت بۆ بنێرن 👀.`);
  }
});

bot.on('message', (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;

  if (users[chatId] && users[chatId].sendingTo) {
    const targetId = users[chatId].sendingTo;
    bot.sendMessage(targetId, `📩 پەیامی نەناسراو:\n${text}`);
    bot.sendMessage(chatId, `✅ پەیامەکەت نێردرا.`);
    delete users[chatId];
  }
});