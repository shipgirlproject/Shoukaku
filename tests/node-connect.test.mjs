import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { WebSocketServer } from "ws";
import { Constants, Node } from "../dist/index.mjs";

test("connect succeeds after a failed attempt", async () => {
	let attempts = 0;
	const websocketServer = new WebSocketServer({ noServer: true });
	const server = createServer();

	server.on("upgrade", (request, socket, head) => {
		attempts++;
		if (attempts === 1) {
			socket.destroy();
			return;
		}

		websocketServer.handleUpgrade(request, socket, head, (websocket) => {
			websocket.send(JSON.stringify({ op: "ready", resumed: false, sessionId: "test-session" }));
		});
	});

	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	const { port } = server.address();

	const manager = {
		id: "123456789",
		options: {
			structures: {},
			userAgent: "shoukaku-test",
			reconnectTries: 3,
			reconnectInterval: 0,
			resume: false,
			moveOnDisconnect: false,
		},
		connections: new Map(),
	};

	const node = new Node(manager, { name: "test", url: `127.0.0.1:${port}`, auth: "test" });
	node.on("error", () => {});

	try {
		await node.connect();
		await new Promise((resolve) => setTimeout(resolve, 50));

		assert.equal(attempts, 2);
		assert.equal(node.state, Constants.State.CONNECTED);
		assert.equal(node.sessionId, "test-session");
	} finally {
		node.disconnect(1000);
		websocketServer.close();
		await new Promise((resolve) => server.close(resolve));
	}
});
