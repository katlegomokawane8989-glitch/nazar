const fs = require("fs-extra");
const path = require("path");

const DB_PATH = path.join(__dirname, "approval.json");
const SUPPORT_GC = "1496599381339519";
const OFFICIAL_GC = "1496599381339519";
const TIMEOUT = 30000;

global.approvalTimers ??= {};

function readDB() {
    if (!fs.existsSync(DB_PATH)) {
        fs.writeJsonSync(DB_PATH, {
            approved: [OFFICIAL_GC],
            pending: {}
        }, { spaces: 2 });
    }
    return fs.readJsonSync(DB_PATH);
}

function saveDB(db) {
    fs.writeJsonSync(DB_PATH, db, { spaces: 2 });
}

function isAdmin(uid) {
    const admins = global.GoatBot?.config?.adminBot || [];
    return admins.map(String).includes(String(uid));
}

async function getInviteLink(api, tid) {
    try {
        const info = await api.getThreadInfo(tid);
        return info.inviteLink || info.threadInviteLink || null;
    } catch {
        return null;
    }
}

module.exports = {
    config: {
        name: "approval",
        version: "3.0",
        author: "NZR",
        role: 0,
        countDown: 0,
        description: {
            en: "NZR exclusive group protection"
        },
        category: "system"
    },

    onStart: async function ({ api, event }) {
        const tid = String(event.threadID);
        const uid = String(event.senderID);

        if (tid !== SUPPORT_GC) return;

        if (!isAdmin(uid)) {
            return api.sendMessage(
                "❌ Only bot administrators can use these commands.",
                tid
            );
        }

        const match = event.body?.trim().toLowerCase()
            .match(/^(stay|leave|join)\s+(\d+)$/);

        if (!match) return;

        const action = match[1];
        const number = Number(match[2]);

        const db = readDB();
        const pending = Object.entries(db.pending);
        const selected = pending[number - 1];

        if (!selected) {
            return api.sendMessage(
                "❌ Invalid group number or no pending group found.",
                tid
            );
        }

        const [groupID, info] = selected;

        if (action === "join") {
            const invite = info.invite || await getInviteLink(api, groupID);

            if (!invite) {
                return api.sendMessage(
                    `❌ Cannot retrieve an invitation link.\n\nGroup: ${info.name}\nTID: ${groupID}`,
                    tid
                );
            }

            return api.sendMessage(
                `🔗 GROUP INVITATION\n\nGroup: ${info.name}\n\n${invite}`,
                tid
            );
        }

        clearTimeout(global.approvalTimers[groupID]);

        if (action === "stay") {
            if (!db.approved.includes(groupID)) {
                db.approved.push(groupID);
            }

            delete db.pending[groupID];
            saveDB(db);

            return api.sendMessage(
                `✅ GROUP APPROVED\n\nGroup: ${info.name}\nThe bot can now work in this group.`,
                tid
            );
        }

        if (action === "leave") {
            delete db.pending[groupID];
            db.approved = db.approved.filter(id => id !== groupID);
            saveDB(db);

            await api.sendMessage(
                `🚫 GROUP REJECTED\n\nGroup: ${info.name}\nThe bot is leaving.`,
                tid
            );

            try {
                await api.removeUserFromGroup(
                    api.getCurrentUserID(),
                    groupID
                );
            } catch (error) {
                console.error(error);
            }
        }
    },

    onEvent: async function ({ event, api }) {
        if (event.logMessageType !== "log:subscribe") return;

        const botID = String(api.getCurrentUserID());
        const added = event.logMessageData?.addedParticipants || [];

        if (!added.some(user => String(user.userFbId) === botID)) return;

        const tid = String(event.threadID);

        if (tid === OFFICIAL_GC) return;

        const db = readDB();

        if (db.approved.includes(tid) || db.pending[tid]) return;

        let threadInfo = {};

        try {
            threadInfo = await api.getThreadInfo(tid);
        } catch (error) {
            console.error(error);
        }

        const name = threadInfo.threadName || "Unknown Group";
        const invite = await getInviteLink(api, tid);

        db.pending[tid] = {
            name,
            addedBy: String(event.author || "Unknown"),
            invite,
            time: Date.now()
        };

        saveDB(db);

        const number = Object.keys(db.pending).indexOf(tid) + 1;

        await api.sendMessage(
`╭────「 NZR BOT PROTECTION 」
│
│ ⚠️ NEW GROUP DETECTED
│
│ Group: ${name}
│ TID: ${tid}
│ Added by: ${event.author || "Unknown"}
│
│ 🔗 INVITATION:
│ ${invite || "Unavailable"}
│
│ stay ${number} — APPROVE
│ leave ${number} — REJECT
│ join ${number} — GET GROUP LINK
│
│ ⏳ TIME LIMIT: 30 SECONDS
╰────────────────`,
            SUPPORT_GC
        );

        global.approvalTimers[tid] = setTimeout(async () => {
            const latest = readDB();

            if (!latest.pending[tid] ||
                latest.approved.includes(tid)) return;

            delete latest.pending[tid];
            saveDB(latest);

            await api.sendMessage(
                `⌛ APPROVAL EXPIRED\n\nGroup: ${name}\nThe bot is leaving.`,
                SUPPORT_GC
            );

            try {
                await api.removeUserFromGroup(botID, tid);
            } catch (error) {
                console.error(error);
            }
        }, TIMEOUT);
    }
};