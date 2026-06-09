import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import "./App.css";

const socket = io("http://localhost:8080", {
    reconnectionAttempts: 5,
    reconnectionDelay: 3000,
});

const COLORS = ["#c94f2a", "#2a7a4f", "#5a4fcf", "#b5621e", "#1e6b8a", "#7a3d6b", "#3d7a3d"];

function getColor(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
    return COLORS[Math.abs(h) % COLORS.length];
}

function Avatar({ name, size = 24 }) {
    const color = getColor(name || "?");
    return (
        <div className="avatar" style={{
            width: size, height: size,
            fontSize: size * 0.40,
            color,
            background: color + "18",
            border: `1px solid ${color}33`,
        }}>
            {(name || "?")[0].toUpperCase()}
        </div>
    );
}

export default function App() {
    const [message, setMessage] = useState("");
    const [room, setRoom] = useState("");
    const [id, setId] = useState("");
    const [roomName, setRoomName] = useState("");
    const [joinedRoom, setJoinedRoom] = useState("");
    const [connected, setConnected] = useState(false);
    const [chat, setChat] = useState([]);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        socket.on("connect", () => { setConnected(true); setId(socket.id); });
        socket.on("disconnect", () => setConnected(false));
        socket.on("recieve-message", (data) => {
            setChat(c => [...c, { text: data, mine: false, time: now() }]);
        });
        return () => socket.disconnect();
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chat]);

    function now() {
        return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
    }

    const handleJoin = (e) => {
        e.preventDefault();
        if (!roomName.trim()) return;
        socket.emit("join-room", roomName);
        setJoinedRoom(roomName);
        setRoom(roomName);
        setChat(c => [...c, { text: `Joined "${roomName}"`, system: true, time: now() }]);
        setRoomName("");
        setTimeout(() => inputRef.current?.focus(), 300);
    };

    const handleSend = (e) => {
        e.preventDefault();
        if (!message.trim()) return;
        socket.emit("message", { message, room });
        setChat(c => [...c, { text: message, mine: true, time: now() }]);
        setMessage("");
        inputRef.current?.focus();
    };

    const handleLeave = () => {
        if (!joinedRoom) return;
        socket.emit("Leave", joinedRoom);
        setChat(c => [...c, { text: `Left "${joinedRoom}"`, system: true, time: now() }]);
        setJoinedRoom("");
        setRoom("");
    };

    return (
        <div className="chat-root">
            <div className="chat-shell">

                {/* Sidebar */}
                <aside className="sidebar">
                    <div className="sidebar-logo">
                        <div className="sidebar-logo-icon">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f0ede8" strokeWidth="2" strokeLinecap="round">
                                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72A8.967 8.967 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                        </div>
                        <span className="sidebar-logo-text">rooms</span>
                    </div>

                    <div>
                        <div className="sidebar-section-label">join room</div>
                        <div style={{ height: 12 }} />
                        <form className="join-bar" onSubmit={handleJoin}>
                            <input
                                className="join-input"
                                value={roomName}
                                onChange={e => setRoomName(e.target.value)}
                                placeholder="room name…"
                            />
                            <button className="join-btn" type="submit">→ join</button>
                        </form>
                    </div>

                    {joinedRoom && (
                        <div>
                            <div className="sidebar-section-label">active</div>
                            <div style={{ height: 12 }} />
                            <div className="sidebar-room">
                                <span className="sidebar-room-hash">#</span>
                                <span className="sidebar-room-name">{joinedRoom}</span>
                                <button className="leave-btn" onClick={handleLeave} title="Leave room">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="sidebar-footer">
                        <div className={`status-pill ${connected ? "online" : "offline"}`}>
                            <div className="status-dot" />
                            <span>{connected ? "online" : "offline"}</span>
                        </div>
                        {id && <div className="socket-id">{id.slice(0, 20)}…</div>}
                    </div>
                </aside>

                {/* Main */}
                <div className="main-panel">
                    <div className="top-bar">
                        <div>
                            <div className="top-bar-title">
                                {joinedRoom ? `# ${joinedRoom}` : "select a room"}
                            </div>
                            <div className="top-bar-sub">
                                {joinedRoom ? `${chat.filter(m => !m.system).length} messages` : "join a room from the sidebar"}
                            </div>
                        </div>
                    </div>

                    <div className="messages-wrap">
                        {chat.length === 0 && (
                            <div className="empty-state">
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
                                    <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72A8.967 8.967 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span>nothing here yet</span>
                            </div>
                        )}

                        {chat.map((msg, i) => {
                            if (msg.system) return (
                                <div key={i} className="system-line">
                                    <hr /><span>{msg.text}</span><hr />
                                </div>
                            );
                            return (
                                <div key={i} className={`msg-row ${msg.mine ? "mine" : ""}`}>
                                    {!msg.mine && <Avatar name={id} size={24} />}
                                    <div className={`msg-bubble ${msg.mine ? "mine" : "other"}`}>
                                        <div className="msg-text">{msg.text}</div>
                                        <div className="msg-time">{msg.time}</div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    <form className="msg-form" onSubmit={handleSend}>
                        <input
                            ref={inputRef}
                            className="msg-input"
                            value={message}
                            onChange={e => setMessage(e.target.value)}
                            placeholder={joinedRoom ? "type a message…" : "join a room first…"}
                            disabled={!joinedRoom}
                        />
                        <button className="send-btn" type="submit" disabled={!joinedRoom || !message.trim()}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13" />
                                <polygon points="22 2 15 22 11 13 2 9 22 2" />
                            </svg>
                        </button>
                    </form>
                </div>

            </div>
        </div>
    );
}