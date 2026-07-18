/**
 * StarsHub — минимальный бот-компаньон (Node 18+, без зависимостей).
 * Задача на этапе запуска одна: отвечать на /start кнопкой открытия Mini App.
 * Позже сюда же приедут пуши статусов заказов (карта пушей из UX-дока).
 *
 * Запуск:  BOT_TOKEN=123:ABC WEBAPP_URL=https://your.domain node bot.mjs
 * На VPS держать через pm2:  pm2 start bot.mjs --name starshub-bot
 */
const TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL; // https-домен со статикой out/
if (!TOKEN || !WEBAPP_URL) {
  console.error('Нужны переменные BOT_TOKEN и WEBAPP_URL');
  process.exit(1);
}
const API = `https://api.telegram.org/bot${TOKEN}`;

async function tg(method, payload) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) console.error(method, data.description);
  return data;
}

async function onMessage(msg) {
  const chatId = msg.chat.id;
  const text = msg.text ?? '';

  if (text.startsWith('/start')) {
    // deeplink-параметр из t.me/bot?start=ref_XXX пробрасываем в Mini App
    const param = text.split(' ')[1];
    const url = param ? `${WEBAPP_URL}?tgWebAppStartParam=${encodeURIComponent(param)}` : WEBAPP_URL;
    await tg('sendMessage', {
      chat_id: chatId,
      text: '⭐ StarsHub — Stars дешевле на ~35%.\n\nПокупка себе или другу за пару минут, живой статус каждого заказа, чек навсегда.',
      reply_markup: {
        inline_keyboard: [[{ text: 'Открыть StarsHub', web_app: { url } }]],
      },
    });
    return;
  }

  await tg('sendMessage', {
    chat_id: chatId,
    text: 'Все действия — в приложении. Нажмите кнопку ниже 👇',
    reply_markup: {
      inline_keyboard: [[{ text: 'Открыть StarsHub', web_app: { url: WEBAPP_URL } }]],
    },
  });
}

/* long polling — без вебхуков, работает с любого сервера и даже из Termux */
let offset = 0;
async function loop() {
  try {
    const { result = [] } = await tg('getUpdates', { timeout: 50, offset, allowed_updates: ['message'] });
    for (const upd of result) {
      offset = upd.update_id + 1;
      if (upd.message) await onMessage(upd.message).catch(console.error);
    }
  } catch (e) {
    console.error('poll error', e.message);
    await new Promise((r) => setTimeout(r, 3000));
  }
  loop();
}

console.log('StarsHub bot запущен (long polling)');
loop();
