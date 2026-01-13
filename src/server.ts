import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { Poll } from "./polls.js";

const server = http.createServer();

interface Users {
    userId: string,
    websocket: WebSocket
}
interface Polls {
    pollId: string,
    poll: Poll
}
const polls: Polls[] = [];
const users: Users[] = [];

server.on('request', (req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end('<h1>Hello world</h1>');
})

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
    ws.on('error', console.error);


    ws.on('message', (data) => {
        const buffToStringData = data.toString();
        const parsedData = JSON.parse(buffToStringData);
        const { type } = parsedData;
        try {
            if (type === "create") {
                const { question } = parsedData;
                const pollId = crypto.randomUUID();
                const userId = crypto.randomUUID();

                const poll = new Poll(pollId, question, userId);
                polls.push({ pollId: pollId, poll: poll });
                users.push({ userId: userId, websocket: ws });

                const payload = {
                    msg: "poll created",
                    pollId: pollId,
                    userId: userId
                }
                const jsonPayload = JSON.stringify(payload);
                ws.send(jsonPayload);
                console.log(polls);

            }
            if (type === "addOption") {
                const { pollId, option, userId } = parsedData;

                //check if poll exists;
                const getPoll = polls.find(p => p.pollId === pollId);
                if (!getPoll) {
                    console.error("invalid poll");
                    return;
                }
                //check if user is the author
                if (userId !== getPoll.poll.author) {
                    console.log("doesnt have permission to modify poll");
                    return;
                }
                //now add option
                getPoll.poll.addOption(option);
                const payload = {
                    msg: "option added",
                    pollId: pollId
                }
                const jsonPayload = JSON.stringify(payload);
                ws.send(jsonPayload);
                console.log(getPoll.poll.options.length);
            }

            if (type === "join") {
                const { pollId } = parsedData;
                //check if user already exists using websocket object not ideal
                const userExists = users.find((u) => u.websocket === ws);
                if (userExists) {
                    console.log("user already exists");
                    ws.send("user already exists");
                }
                //check for valid pollId
                const isValidPoll = polls.find((p) => p.pollId === pollId);
                if (!isValidPoll) {
                    console.log("invalid pollid");
                    ws.send("invalid pollid");
                }
                const userId = crypto.randomUUID();
                isValidPoll?.poll.addUser(userId);
                users.push({ userId: userId, websocket: ws });

                const payload = {
                    msg: "user added sucessfully",
                    userId: userId,
                    pollId: pollId,
                    question: isValidPoll?.poll.question,
                    options: isValidPoll?.poll.options
                }
                const jsonPayload = JSON.stringify(payload);
                ws.send(jsonPayload);

                //broadcast new user joined
                users.forEach((x) => {
                    const newUser = {
                        msg: "new user joined",
                        totalUsers: users.length
                    }
                    const jsonNewUser = JSON.stringify(newUser);
                    if (x.websocket !== ws) {
                        x.websocket.send(jsonNewUser);
                    }
                })
            }
            if (type === "vote") {
                const { pollId, userId, optionId } = parsedData;
                //check for valid poll
                const isValidPoll = polls.find((p) => p.pollId === pollId);
                if (!isValidPoll) {
                    console.log("invalid poll");
                    ws.send("invalid poll");
                    return;
                }
                //add vote and check if user has already voted
                const didVote = isValidPoll.poll.addVote(optionId, userId);
                if (didVote) {
                    users.forEach((x) => {
                        const payloadOptions = isValidPoll.poll.options;
                        const jsonUpdates = JSON.stringify(payloadOptions);
                        x.websocket.send(jsonUpdates);
                    })
                }
            }
        } catch (error) {
            ws.send("invalid json");
            return;
        }
    })
    ws.send("hello from server");
});

server.listen(3000, () => {
    console.log("server listening on port 3000");
});
