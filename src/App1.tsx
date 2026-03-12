/*
import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

const PARTITION_LABELS: Record<number, string> = {
    0: "EUR",
    1: "USD",
    2: "Other",
};

const COLORS = ["#4a9eed", "#f59e0b", "#8b5cf6"];

export default function PartitionChart() {
    const [data, setData] = useState<{ partition: string; count: number }[]>([]);

    const fetchStats = () => {
        fetch("http://localhost:8080/api/stats/partitions")
            .then(r => r.json())
            .then((counts: Record<string, number>) => {
                setData(
                    Object.entries(counts).map(([p, count]) => ({
                        partition: `P${p} (${PARTITION_LABELS[Number(p)] ?? "?"})`,
                        count,
                    }))
                );
            });
    };

    // Refresh every 3 seconds
    useEffect(() => {
        fetchStats();
        const id = setInterval(fetchStats, 3000);
        return () => clearInterval(id);
    }, []);

    return (
        <div style={{ background: "#1e1e2e", border: "1px solid #2a2a3e", borderRadius: 10, padding: 16, marginBottom: 20 }}>
            <div style={{ fontSize: 13, color: "#888", marginBottom: 12 }}>📊 Messages per partition</div>
            <BarChart width={340} height={160} data={data}>
                <XAxis dataKey="partition" tick={{ fill: "#888", fontSize: 11 }} />
                <YAxis tick={{ fill: "#888", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#13131f", border: "1px solid #2a2a3e", color: "#fff" }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
            </BarChart>
        </div>
    );
}
 */