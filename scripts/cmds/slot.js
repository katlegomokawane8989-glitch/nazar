module.exports = {
 config: {
 name: "slot",
 version: "1.0",
 author: "Chitron Bhattacharjee",
 shortDescription: {
 en: "Slot game",
 },
 longDescription: {
 en: "Slot game.",
 },
 category: "𝗙𝗨𝗡 & 𝗚𝗔𝗠𝗘",
 },
 langs: {
 en: {
 invalid_amount: "Enter a valid and positive amount to have a chance to win double",
 not_enough_money: "Check your balance if you have that amount",
 spin_message: "Spinning...",
 win_message: "You won $%1, buddy!",
 lose_message: "You lost $%1, buddy.",
 jackpot_message: "Jackpot! You won $%1 with three %2 symbols, buddy!",
 },
 },
 onStart: async function ({ args, message, event, envCommands, usersData, commandName, getLang }) {
 const { senderID } = event;
 const userData = await usersData.get(senderID);
 const amount = Number(args[0]);
 const balance = Number(userData.money) || 0;

 if (!Number.isSafeInteger(amount) || amount <= 0) {
 return message.reply(getLang("invalid_amount"));
 }

 if (amount > balance) {
 return message.reply(getLang("not_enough_money"));
 }

 const slots = ["🤍", "🖤", "💚", "🖤", "🤍", "💚", "💚", "🖤", "🤍"];
 const slot1 = slots[Math.floor(Math.random() * slots.length)];
 const slot2 = slots[Math.floor(Math.random() * slots.length)];
 const slot3 = slots[Math.floor(Math.random() * slots.length)];

 const winnings = calculateWinnings(slot1, slot2, slot3, amount);

 await usersData.addMoney(senderID, winnings);

 const messageText = getSpinResultMessage(slot1, slot2, slot3, winnings, getLang);

 return message.reply(messageText);
 },
};

function calculateWinnings(slot1, slot2, slot3, betAmount) {
 if (slot1 === "🤍" && slot2 === "🤍" && slot3 === "🤍") {
 return betAmount * 10;
 } else if (slot1 === "🖤" && slot2 === "🖤" && slot3 === "🖤") {
 return betAmount * 5;
 } else if (slot1 === slot2 && slot2 === slot3) {
 return betAmount * 3;
 } else if (slot1 === slot2 || slot1 === slot3 || slot2 === slot3) {
 return betAmount * 2;
 } else {
 return -betAmount;
 }
}

function getSpinResultMessage(slot1, slot2, slot3, winnings, getLang) {
 if (winnings > 0) {
 if (slot1 === "💚" && slot2 === "💚" && slot3 === "💚") {
 return getLang("jackpot_message", winnings, "🧡");
 } else {
 return getLang("win_message", winnings) + `\[ ${slot1} | ${slot2} | ${slot3} ]`;
 }
 } else {
 return getLang("lose_message", -winnings) + `\[ ${slot1} | ${slot2} | ${slot3} ]`;
 }
}