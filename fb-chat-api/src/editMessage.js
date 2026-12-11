"use strict";

var utils = require("../utils");

module.exports = function (defaultFuncs, api, ctx) {
	return function editMessage(text, messageID, callback) {
		const hasCallback = typeof callback === "function";
		let resolvePromise;
		let rejectPromise;
		const returnPromise = hasCallback ? null : new Promise((resolve, reject) => {
			resolvePromise = resolve;
			rejectPromise = reject;
		});

		function finish(err) {
			if (hasCallback)
				return callback(err || null);
			if (err)
				return rejectPromise(err);
			resolvePromise();
		}

		if (typeof text !== "string") {
			finish(new TypeError("Message text must be a string."));
			return returnPromise;
		}
		if (typeof messageID !== "string" && typeof messageID !== "number") {
			finish(new TypeError("Message ID must be a string or number."));
			return returnPromise;
		}
		if (!ctx.mqttClient) {
			finish(new Error("Not connected to MQTT."));
			return returnPromise;
		}

		const requestID = ++ctx.wsReqNumber;
		const taskID = ++ctx.wsTaskNumber;
		const payload = {
			message_id: messageID.toString(),
			text
		};
		const task = {
			failure_count: null,
			label: "742",
			payload: JSON.stringify(payload),
			queue_name: "edit_message",
			task_id: taskID
		};
		const context = {
			app_id: "2220391788200892",
			payload: JSON.stringify({
				data_trace_id: null,
				epoch_id: Number(utils.generateOfflineThreadingID()),
				tasks: [task],
				version_id: "6903494529735864"
			}),
			request_id: requestID,
			type: 3
		};

		ctx.mqttClient.publish("/ls_req", JSON.stringify(context), { qos: 1, retain: false }, finish);
		return returnPromise;
	};
};
