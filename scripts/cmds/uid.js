const { findUid } = global.utils;

module.exports = {
  config: {
    name: "uid",
    version: "1.9",
    author: "Katlego",
    countDown: 5,
    role: 0,
    shortDescription: { en: "View UID" },
    longDescription: { en: "View a user's UID" },
    category: "info",
    guide: { en: "{pn} / @tag / reply / link" }
  },

  onStart: async function ({ message, event, args }) {
    let uid;

    if (event.messageReply) uid = event.messageReply.senderID;
    else if (args[0] && /^https?:\/\/[^ "]+$/i.test(args[0])) {
      try {
        uid = await findUid(args[0]);
      } catch {
        return message.reply("❌ Invalid profile link.");
      }
    }

    if (!uid) uid = Object.keys(event.mentions || {})[0] || event.senderID;
    return message.reply(`🆔 UID: ${uid}`);
  }
};
