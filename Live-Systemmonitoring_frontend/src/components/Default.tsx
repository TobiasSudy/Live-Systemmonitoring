import {useEffect, useRef, useState} from 'react';
import type {MetricsMessage, ServerMessage} from "../servermessages.ts";
import type {SubscribeMessage, UnsubscribeMessage} from "../clientmessages.ts";
import {Card, CardContent, Checkbox, FormControlLabel, Grid, Typography} from "@mui/material";
// import type {ServerMessage} from "../servermessages.ts";
// import type {ClientMessage} from "../clientmessages.ts";

const WS_PATH = "ws://localhost:9995";

const Def = () => {

    const [socket, setSocket] = useState<WebSocket|null>(null);
    const [clientId, setClientId] = useState<string|null>(null);
    const [cpu, setCpu] = useState<number|null>(null);
    const [memory, setMemory] = useState<{used: number; total: number} | null>(null);
    const [subscribeCpu, setSubscribeCpu] = useState(false);
    const [subscribeMemory, setSubscribeMemory] = useState(false);
    const [alertMsg, setAlertMsg] = useState<string | null>(null);

    const wsRef =
        useRef<WebSocket | null>(null);

    useEffect(() => {
        console.log("useEffect");
        const ws = new WebSocket(WS_PATH);
        wsRef.current = ws;
        
        ws.onmessage = (event) => {
            const msg: ServerMessage = JSON.parse(event.data);
            
            switch (msg.type){
                case "welcome":
                    setClientId(msg.clientId)
                    break;
                case "metrics":
                    { const metrics = msg as MetricsMessage;
                    if (metrics.data.cpu !== undefined) setCpu(metrics.data.cpu);
                    if (metrics.data.memory !== undefined) setMemory(metrics.data.memory); break;
                    }
                case "client-connected":
                    console.log("client connected ", msg.clientId);
                    break;
                case "client-disconnected":
                    console.log("client-disconnected ", msg.clientId);
                    break;

            }
        };
        setSocket(wsRef.current);

        return () => ws.close();
    },[]);

    const handleCheckboxChange = (metric: "cpu" | "memory", checked: boolean) => {
        if (!socket) return;

        const msg: SubscribeMessage | UnsubscribeMessage =
            checked ? {type: "subscribe", metric} : {type : "unsubscribe", metric};

        socket.send(JSON.stringify(msg));

        if (metric === "cpu") setSubscribeCpu(checked);
        if (metric === "memory") setSubscribeMemory(checked);
    }

    return (
            <div style={{ flex: 2, display: "flex",
                flexDirection: "column", margin: "2rem auto",
                fontFamily: "system-ui, sans-serif"}}>
                <Typography variant={"h4"} gutterBottom>
                    Metrics Dashboard
                </Typography>
                
                <div>
                    <FormControlLabel
                        control={
                        <Checkbox
                            checked={subscribeCpu}
                            onChange={(e) =>
                                handleCheckboxChange("cpu", e.target.checked)}
                        />}
                        label={"CPU"}
                    />
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={subscribeMemory}
                                onChange={(e) =>
                                    handleCheckboxChange("memory", e.target.checked)}
                            />}
                        label={"Memory"}
                    />
                </div>
                <Grid container spacing={2} style={{marginTop: 20}}>
                    {
                        subscribeCpu && cpu !== null && (
                            <Grid item xs={12} md={6}>
                                <Card>
                                    <CardContent>
                                        <Typography variant="h6">CPU Auslastung</Typography>
                                        <Typography>{cpu.toFixed(1)}%</Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        )
                    }
                    {
                        subscribeMemory && memory !== null && (
                            <Grid item xs={12} md={6}>
                                <Card>
                                    <CardContent>
                                        <Typography variant="h6">Memory</Typography>
                                        <Typography>
                                            {Math.round(memory.used / 1024 / 1024)} MB /{" "}
                                            {Math.round(memory.total / 1024 / 1024)} MB
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        )
                    }
                </Grid>
            </div>
    );
};

export default Def;