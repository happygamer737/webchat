const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 8080 });
console.log("WebSocket server running on ws://localhost:8080");

// Store online users and recent messages
const users = new Map(); // ws -> username
const recentMessages = []; // store last 10 messages

wss.on('connection', (ws) => {
    console.log("Client connected");

    ws.on('message', (message) => {
        if (message instanceof Buffer) message = message.toString();

        // Check for join/typing messages
        if (message.startsWith("__join__:")) {
            const username = message.split("__join__:")[1];
            users.set(ws, username);

            // Send last 10 messages to new user
            recentMessages.forEach(msg => ws.send(msg));

            // Broadcast join notification
            broadcast(`System: ${username} has joined the chat ✅`);
            sendUserList();
            return;
        }

        if (message.endsWith("is typing...")) {
            // Broadcast typing status to others
            broadcastTyping(ws, message);
            return;
        }

        // Regular message, store in history
        recentMessages.push(message);
        if (recentMessages.length > 10) recentMessages.shift();

        broadcast(message);
    });

    ws.on('close', () => {
        const username = users.get(ws);
        if (username) {
            broadcast(`System: ${username} has left the chat ❌`);
            users.delete(ws);
            sendUserList();
        }
    });
});

// Broadcast to all clients
function broadcast(message) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) client.send(message);
    });
}

// Broadcast typing status to others
function broadcastTyping(senderWs, message) {
    wss.clients.forEach(client => {
        if (client !== senderWs && client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// Send current online users list
function sendUserList() {
    const usernames = Array.from(users.values()).join(",");
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send("__users__:" + usernames);
        }
    });
}
