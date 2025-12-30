import WebSocket, { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 9999 });

wss.on("connection", function (ws) {
  console.log("Client connected");

  ws.on("message", function (data) {
    const parsedData = JSON.parse(data.toString());
    console.log(parsedData);

    if (parsedData.offer) {
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ offer: parsedData.offer }));
        }
      });
    } else if (parsedData.answer) {
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ answer: parsedData.answer }));
        }
      });
    } else if (parsedData.candidate) {
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ candidate: parsedData.candidate }));
        }
      });
    }

    ws.send(data);
  });

  ws.on("close", function () {
    console.log("Client disconnected");
  });
});
