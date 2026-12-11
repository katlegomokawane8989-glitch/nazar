const { config } = global.GoatBot;

module.exports = {
config: {
name: "edit",
version: "1.0",
author: "NZR",
countDown: 2,
role: 2,
description: "Edit the bot's replied message",
category: "owner",
guide: {
en: "{pn} <new text> (reply to bot message)"
}
},

onStart: async function ({ api, event, args }) {
const newText = args.join(" ");

if (!event.messageReply) {
  return api.sendMessage(
    "⚠️ Reply to a message sent by the bot first.",
    event.threadID
  );
}

if (!newText) {
  return api.sendMessage(
    "⚠️ Provide the new text.\nExample: -edit 😒",
    event.threadID
  );
}

const reply = event.messageReply;

if (!reply.senderID || reply.senderID !== api.getCurrentUserID()) {
  return api.sendMessage(
    "❌ You can only edit messages sent by the bot.",
    event.threadID
  );
}

try {
  await api.editMessage(newText, reply.messageID);
} catch (err) {
  return api.sendMessage(
    "❌ Failed to edit the message. It may be too old or unavailable.",
    event.threadID
  );
}

}
};