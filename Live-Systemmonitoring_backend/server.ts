import http from "http";
import app from "./app.js";
import { WebSocketServer, WebSocket } from "ws";
// @ts-ignore
import { ClientMessage } from "./types/clientmessages";
// @ts-ignore
import { ServerMessage, WelcomeMessage, MetricsMessage } from "./types/servermessages";
import si from "systeminformation"

interface ClientWebSocket extends WebSocket {
    clientId: string;
    subscribedMetrics: Set<string>;
    isAlive?: boolean;
}

const port: number = process.env.PORT ? Number(process.env.PORT) : 9995;

const server = http.createServer(app);

server.listen(port, () => {
    console.log(`HTTP- und WebSocket-Server läuft auf Port ${port}`);
});

const wss = new WebSocketServer({ server });

let nextId = 1;
const clientsById = new Map<string, ClientWebSocket>()
const names = new Map<string, string>();

wss.on("close", () => {
        console.log("connection closed");
})

wss.on("error", (err) => {
    console.log("error");
    console.log(err.message);
})

wss.on("connection", (socket: ClientWebSocket) => {
    socket.clientId = `c${nextId++}`;
    socket.subscribedMetrics = new Set();
    console.log("connection established to", socket.clientId);

    const welcomeMsg: WelcomeMessage = {
        type: "welcome",
        clientId: socket.clientId
    };
    socket.send(JSON.stringify(welcomeMsg));

    const connectMsg: ServerMessage = {
        type: 'client-connected',
        clientId: socket.clientId,
    }
    clientsById.forEach((c) => c.send(JSON.stringify(connectMsg)));
    clientsById.set(socket.clientId, socket);

    socket.on("message", (data: WebSocket.RawData) => {
        try {
            const msg: ClientMessage = JSON.parse(data.toString());

            if (msg.type === "subscribe"){
                socket.subscribedMetrics.add(msg.metric);
            }else if (msg.type === "unsubscribe"){
                socket.subscribedMetrics.delete(msg.metric);
            }
        }catch (err){
            console.error("Invalid client message ", err)
        }
    });

    socket.on("close", (code: number, reason ) => {
       clientsById.delete(socket.clientId);

       const disconnected: ServerMessage = {
           type: "client-disconnected",
           clientId: socket.clientId,
       }
       clientsById.forEach((c) => c.send(JSON.stringify(disconnected)));
    })
});

async function getMetrics(){
    const cpu = await si.currentLoad();
    const mem = await si.mem();

    return {
        cpu: cpu.currentLoad,
        memory: {
            used: mem.used,
            total: mem.total
        }
    };
}

async function sendMetrics(){
    const metrics = await getMetrics();

    clientsById.forEach((c) => {
        const dataToSend: MetricsMessage = {
            type: "metrics",
            data: {}
        };

        if (c.subscribedMetrics.has("cpu")){
            dataToSend.data.cpu = metrics.cpu;
        }
        if (c.subscribedMetrics.has("memory")){
            dataToSend.data.memory = metrics.memory;
        }

        if (Object.keys(dataToSend.data).length > 0){
            c.send(JSON.stringify(dataToSend));
        }
    })
}
setInterval(sendMetrics, 2000);