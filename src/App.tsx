import { useState, useEffect } from "react";
import type { Transaction, TransactionStatus } from "./types/Transaction";

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = "live" | "dlt";

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<TransactionStatus, { color: string; bg: string; border: string; label: string }> = {
    OK:         { color: "#22c55e", bg: "#052e16", border: "#16a34a", label: "✅ OK" },
    SUSPICIOUS: { color: "#f59e0b", bg: "#1c0a00", border: "#d97706", label: "⚠️ SUSPICIOUS" },
    INVALID:    { color: "#ef4444", bg: "#1c0000", border: "#dc2626", label: "❌ INVALID" },
    REPLAYED:   { color: "#a78bfa", bg: "#1e1b4b", border: "#6d28d9", label: "⏪ REPLAYED" },
};

// ─── Components ───────────────────────────────────────────────────────────────

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
    return (
        <div style={{ background: "#1e1e2e", border: `1px solid ${color}33`, borderRadius: 12, padding: "16px 24px", minWidth: 120, textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
            <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>{label}</div>
        </div>
    );
}

/*function TransactionRow({ tx, isNew }: { tx: Transaction; isNew: boolean }) {
    const cfg  = STATUS_CONFIG[tx.status] ?? STATUS_CONFIG.OK;
    const time = new Date(tx.timestamp).toLocaleTimeString();

    return (
        <div style={{
            display: "grid", gridTemplateColumns: "80px 90px 90px 1fr 130px 130px",
            alignItems: "center", gap: 12, padding: "12px 16px",
            background: isNew ? cfg.bg : "#13131f",
            border: `1px solid ${isNew ? cfg.border : "#2a2a3e"}`,
            borderRadius: 8, marginBottom: 8,
            transition: "background 1s ease, border 1s ease",
            fontSize: 13,
        }}>
            <span style={{ color: "#aaa", fontFamily: "monospace" }}>{tx.id}</span>
            <span style={{ color: "#ccc" }}>{tx.from ?? <span style={{ color: "#ef4444" }}>—</span>}</span>
            <span style={{ color: "#ccc" }}>{tx.to}</span>
            <span style={{ color: "#fff", fontWeight: 600 }}>
        {tx.amount.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
      </span>
            <span style={{
                color: cfg.color, background: cfg.bg,
                border: `1px solid ${cfg.border}`,
                borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600, textAlign: "center",
            }}>
        {cfg.label}
      </span>
            <span style={{ color: "#555", fontSize: 11, textAlign: "right" }}>{time}</span>
        </div>
    );
}*/

function AckTransactionRow({ tx }: { tx: Transaction }) {
    const [acked, setAcked]       = useState(false);
    const [loading, setLoading]   = useState(false);

    const acknowledge = async () => {
        setLoading(true);
        await fetch(`http://localhost:8080/api/transactions/${tx.id}/acknowledge`, {
            method: "POST",
        });
        setAcked(true);
        setLoading(false);
    };

    return (
        <div style={{
            display: "grid",
            gridTemplateColumns: "80px 90px 90px 1fr 120px 110px 100px",
            alignItems: "center", gap: 12,
            padding: "10px 16px",
            background: acked ? "#0a0a0a" : "#13131f",
            border: `1px solid ${acked ? "#1a1a2e" : "#2a2a3e"}`,
            borderRadius: 8, marginBottom: 8,
            opacity: acked ? 0.5 : 1,
            transition: "all 0.4s ease",
            fontSize: 13,
        }}>
            <span style={{ color: "#aaa", fontFamily: "monospace" }}>{tx.id}</span>
            <span style={{ color: "#ccc" }}>{tx.from ?? "—"}</span>
            <span style={{ color: "#ccc" }}>{tx.to}</span>
            <span style={{ color: "#fff", fontWeight: 600 }}>
        €{tx.amount.toLocaleString()}
      </span>
            <span style={{ color: tx.status === "OK" ? "#22c55e" : tx.status === "SUSPICIOUS" ? "#f59e0b" : "#ef4444" }}>
        {tx.status}
      </span>
            <span style={{ color: "#555", fontSize: 11 }}>
        {new Date(tx.timestamp).toLocaleTimeString()}
      </span>

            {/* Acknowledge button — moves the Kafka offset forward */}
            {acked ? (
                <span style={{ color: "#22c55e", fontSize: 12 }}>✓ Committed</span>
            ) : (
                <button onClick={acknowledge} disabled={loading} style={{
                    background: "#052e16", border: "1px solid #16a34a",
                    color: "#22c55e", borderRadius: 6, padding: "4px 10px",
                    cursor: "pointer", fontSize: 11,
                }}>
                    {loading ? "..." : "✓ Ack"}
                </button>
            )}
        </div>
    );
}


function ColumnHeaders() {
    return (
        <div style={{
            display: "grid", gridTemplateColumns: "80px 90px 90px 1fr 130px 130px",
            gap: 12, padding: "0 16px", marginBottom: 8,
            fontSize: 11, color: "#444", textTransform: "uppercase", letterSpacing: 1,
        }}>
            <span>ID</span><span>From</span><span>To</span>
            <span>Amount</span><span>Status</span>
            <span style={{ textAlign: "right" }}>Time</span>
        </div>
    );
}

// ─── Live Feed Tab ────────────────────────────────────────────────────────────

function LiveFeed() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [newIds, setNewIds]             = useState<Set<string>>(new Set());
    const [connected, setConnected]       = useState(false);

    const add = (tx: Transaction) => {
        setTransactions(prev => [tx, ...prev].slice(0, 50));
        setNewIds(prev => new Set([...prev, tx.id]));
        setTimeout(() => setNewIds(prev => { const s = new Set(prev); s.delete(tx.id); return s; }), 2000);
    };

    useEffect(() => {
        const es = new EventSource("http://localhost:8080/api/alerts");
        es.addEventListener("transaction", e => add(JSON.parse(e.data) as Transaction));
        es.onopen  = () => setConnected(true);
        es.onerror = () => setConnected(false);
        return () => es.close();
    }, []);

    const stats = {
        total:      transactions.length,
        ok:         transactions.filter(t => t.status === "OK").length,
        suspicious: transactions.filter(t => t.status === "SUSPICIOUS").length,
        invalid:    transactions.filter(t => t.status === "INVALID").length,
    };

    return (
        <>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 20, fontSize: 12 }}>
                <div style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: connected ? "#22c55e" : "#555",
                    boxShadow: connected ? "0 0 6px #22c55e" : "none",
                    transition: "all 0.3s",
                }} />
                <span style={{ color: connected ? "#22c55e" : "#555" }}>
          {connected ? "LIVE — connected to Kafka" : "Waiting for backend..."}
        </span>
            </div>

            <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
                <StatCard label="Total"      value={stats.total}      color="#4a9eed" />
                <StatCard label="OK"         value={stats.ok}         color="#22c55e" />
                <StatCard label="Suspicious" value={stats.suspicious} color="#f59e0b" />
                <StatCard label="Invalid"    value={stats.invalid}    color="#ef4444" />

                {stats.total > 0 && (
                    <StatCard
                        label="Fraud Rate"
                        value={((stats.suspicious + stats.invalid) / stats.total * 100).toFixed(1) + "%"}
                        color="#8b5cf6"
                    />
                )}
            </div>

            <ColumnHeaders />

            {transactions.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "#333" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>📡</div>
                    <div>{connected ? "Connected — waiting for transactions..." : "Start your Spring Boot backend"}</div>
                </div>
            ) : (
                transactions.map(tx => <AckTransactionRow key={tx.id+ "-" + tx.timestamp} tx={tx} />)
            )}
        </>
    );
}

// ─── DLT Tab ──────────────────────────────────────────────────────────────────

function DltFeed({ onNewMessage }: { onNewMessage: () => void }) {
    const [messages, setMessages] = useState<Transaction[]>([]);
    const [newIds, setNewIds]     = useState<Set<string>>(new Set());
    const [triggering, setTriggering] = useState(false);

    const triggerDlt = async () => {
        setTriggering(true);
        await fetch("http://localhost:8080/api/transactions/trigger-dlt", { method: "POST" });
        setTimeout(() => setTriggering(false), 1000);
    };

    const add = (tx: Transaction) => {
        setMessages(prev => [tx, ...prev].slice(0, 50));
        setNewIds(prev => new Set([...prev, tx.id]));
        setTimeout(() => setNewIds(prev => { const s = new Set(prev); s.delete(tx.id); return s; }), 2000);
        onNewMessage(); // notify App to increment badge
    };

    useEffect(() => {
        const es = new EventSource("http://localhost:8080/api/alerts/dlt");
        es.addEventListener("dlt", e => add(JSON.parse(e.data) as Transaction));
        return () => es.close();
    }, []);

    return (
        <>
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
                <StatCard label="Dead Letters" value={messages.length} color="#dc2626" />
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <div style={{ fontSize: 13, color: "#888" }}>
                    Invalid transactions routed to <code style={{ color: "#ef4444" }}>transactions.DLT</code> topic.
                </div>
                <button onClick={triggerDlt} disabled={triggering} style={{
                    background: "#1c0000", border: "1px solid #dc2626",
                    color: "#ef4444", borderRadius: 8, padding: "6px 14px",
                    cursor: "pointer", fontSize: 12, fontWeight: 600,
                }}>
                    {triggering ? "⏳ Sending..." : "❌ Trigger invalid tx"}
                </button>
            </div>

            <ColumnHeaders />

            {messages.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "#333" }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🗑️</div>
                    <div>No invalid transactions yet</div>
                </div>
            ) : (
                messages.map(tx => <AckTransactionRow key={tx.id+ "-" + tx.timestamp} tx={tx} />)
            )}
        </>
    );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
    const [activeTab, setActiveTab] = useState<Tab>("live");
    const [dltBadge, setDltBadge]  = useState(0);

    const onDltMessage = () => {
        if (activeTab !== "dlt") setDltBadge(b => b + 1);
    };

    const switchTab = (tab: Tab) => {
        setActiveTab(tab);
        if (tab === "dlt") setDltBadge(0); // clear badge when opening DLT tab
    };

    const tabStyle = (tab: Tab) => ({
        padding: "8px 20px",
        borderRadius: 8,
        border: "none",
        cursor: "pointer",
        fontSize: 13,
        fontWeight: 600,
        transition: "all 0.2s",
        background: activeTab === tab ? "#1e1e2e" : "transparent",
        color:      activeTab === tab ? "#fff"    : "#555",
        borderBottom: activeTab === tab ? "2px solid #4a9eed" : "2px solid transparent",
    });

    return (
        <div style={{ minHeight: "100vh", background: "#0d0d1a", color: "#e5e5e5", fontFamily: "system-ui, sans-serif", padding: 24 }}>

            <div style={{ marginBottom: 24 }}>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#fff" }}>🏦 Fraud Alert Dashboard</h1>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#555" }}>Real-time Kafka transaction monitoring</p>
            </div>

            <div style={{ display: "flex", gap: 4, borderBottom: "1px solid #1e1e2e", marginBottom: 24 }}>
                <button style={tabStyle("live")} onClick={() => switchTab("live")}>
                    📡 Live Feed
                </button>

                <button style={{ ...tabStyle("dlt"), position: "relative" }} onClick={() => switchTab("dlt")}>
                    ❌ Dead Letters
                    {dltBadge > 0 && (
                        <span style={{
                            position: "absolute", top: 2, right: 2,
                            background: "#dc2626", color: "#fff",
                            borderRadius: "50%", width: 16, height: 16,
                            fontSize: 9, fontWeight: 700,
                            display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
              {dltBadge > 9 ? "9+" : dltBadge}
            </span>
                    )}
                </button>
            </div>

            <div style={{ display: activeTab === "live" ? "block" : "none" }}>
                <LiveFeed />
            </div>
            <div style={{ display: activeTab === "dlt" ? "block" : "none" }}>
                <DltFeed onNewMessage={onDltMessage} />
            </div>

        </div>
    );
}
