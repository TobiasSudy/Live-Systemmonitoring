export type WelcomeMessage = {
    type: "welcome";
    clientId: string;
};

export type MetricsMessage = {
    type: "metrics";
    data: {
        cpu?: number;
        memory?: {
            used: number;
            total: number;
        }
    }
};

export type ClientConnectedMessage = {
    type: "client-connected";
    clientId: string;
}

export type ClientDisconnectedMessage = {
    type: "client-disconnected";
    clientId: string;
}

export type ServerMessage =
    WelcomeMessage | MetricsMessage | ClientConnectedMessage | ClientDisconnectedMessage;


