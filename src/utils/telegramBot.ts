import TelegramBot from "node-telegram-bot-api";
import prisma from "../config/prisma.config";
import { generateActivationToken } from "./jwt";
import config from "../config";
import axios from "axios";
import {
  findUserSetting,
  updateUserSetting,
  createUserSetting,
} from "../db/userSetting.db-prisma";
import { STATUS } from "../constant";

//Vô telegram tìm bot PhuHoaFreshBot
const bot = new TelegramBot(config.telegram.botToken, {
  polling: process.env.ENABLE_TELEGRAM_POLLING === 'true' || config.env === 'production', // Control via env var or production
});

// Add error handling to suppress polling conflicts
bot.on('polling_error', (error: any) => {
  // Suppress the specific conflict error when multiple instances are running
  if (error.code === 'ETELEGRAM' && error.message.includes('409 Conflict')) {
    // Silently ignore this error - it's expected when multiple instances are running
    return;
  }
  
  // Log other polling errors
  console.error('Telegram bot polling error:', error.message);
});

export default bot.onText(/^\/start(?:\s+(.+))?$/, async (msg, match) => {
  let phone = match?.[1]?.trim();

  if (phone?.startsWith("0")) {
    phone = `+84${phone.slice(1)}`;
  }
  if (!phone) {
    await bot.sendMessage(
      msg.chat.id,
      "Vui lòng gửi theo cú pháp: /start <số điện thoại>. VD: +84123456789 hoặc 0123456789."
    );
    return;
  }

  try {
    const user = await prisma.users.findFirst({
      where: {
        Phone: phone,
        Status: { not: STATUS.DELETED },
      },
    });

    if (!user) {
      await bot.sendMessage(
        msg.chat.id,
        "Không tìm thấy người dùng với số điện thoại này.Vui lòng gửi theo cú pháp: /start <số điện thoại>. VD: +84123456789 hoặc 0123456789."
      );
      return;
    }

    const SETTING_KEY = "2FA_TELEGRAM";

    const existingSetting = await findUserSetting(
      user.Id.toString(),
      SETTING_KEY
    );

    if (existingSetting) {
      await updateUserSetting(existingSetting.id, msg.chat.id.toString());
    } else {
      await createUserSetting(
        user.Id.toString(),
        SETTING_KEY,
        msg.chat.id.toString()
      );
    }

    const token = generateActivationToken(user);
    const link = `${config.swagger.frontendUrl}/auth/activate?token=${token}`;

    await sendTelegramMessage(
      msg.chat.id.toString(),
      `Đây là link xác thực của bạn:\n ${link}`
    );
  } catch (err) {
    console.error(err);
    await bot.sendMessage(msg.chat.id, "Có lỗi xảy ra. Vui lòng thử lại sau.");
  }
});

export const sendTelegramMessage = async (
  chatId: string,
  message: string
): Promise<void> => {
  const BOT_TOKEN = config.telegram.botToken;
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

  await axios.post(url, {
    chat_id: chatId,
    text: message,
    parse_mode: "HTML",
  });
};