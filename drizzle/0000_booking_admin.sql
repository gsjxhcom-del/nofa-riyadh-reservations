CREATE TABLE booking_requests (id TEXT PRIMARY KEY, request_key TEXT NOT NULL UNIQUE, token_hash TEXT NOT NULL, payload TEXT NOT NULL, quote TEXT NOT NULL, guest_name TEXT NOT NULL, phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'review' CHECK(status IN ('review','awaiting_payment','confirmed','rejected')), revision INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE INDEX booking_requests_created ON booking_requests(created_at);
--> statement-breakpoint
CREATE TABLE booking_history (id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id TEXT NOT NULL REFERENCES booking_requests(id), status TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE push_subscriptions (endpoint TEXT PRIMARY KEY, owner_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, last_error TEXT);
--> statement-breakpoint
CREATE TABLE booking_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 1);
