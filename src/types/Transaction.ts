export type TransactionStatus = "OK" | "SUSPICIOUS" | "INVALID" | "REPLAYED";

export interface Transaction {
    id:        string;
    from:      string | null;  // null = invalid transaction
    to:        string;
    amount:    number;
    currency:  string;
    status:    TransactionStatus;
    timestamp: string;         // ISO 8601 string from Instant.toString()
    location?: string;         // v2 only — optional
}

// Helper to determine schema version
export const getVersion = (tx: Transaction): "v1" | "v2" =>
    tx.location != null ? "v2" : "v1";