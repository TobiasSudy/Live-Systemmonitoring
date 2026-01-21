export type ChatTextMessage = {
    type: "message";
    text: string;
}

export type SubscribeMessage = {
    type: 'subscribe';
    metric: "cpu" | "memory";
}

export type UnsubscribeMessage = {
    type: 'unsubscribe';
    metric: "cpu" | "memory";
}

export type ClientMessage = ChatTextMessage | SubscribeMessage | UnsubscribeMessage;