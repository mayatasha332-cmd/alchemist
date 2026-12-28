import { pgTable, serial, text, integer, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";

/**
 * A deployment to a temporary Cloudflare account that is waiting to be claimed. The row (and the short-lived
 * token in it) is deleted as soon as the claim window closes. Only ever read on the server.
 */
export const deployClaims = pgTable("deploy_claims", {
  id: serial("id").primaryKey(),
  accountId: text("account_id").notNull(),
  accountName: text("account_name").notNull(),
  apiToken: text("api_token").notNull(),
  accountExpiresAt: timestamp("account_expires_at", { withTimezone: true }).notNull(),
  claimUrl: text("claim_url").notNull(),
  claimExpiresAt: timestamp("claim_expires_at", { withTimezone: true }).notNull(),
  scriptName: text("script_name").notNull(),
  previewUrl: text("preview_url").notNull(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  deployedAt: timestamp("deployed_at", { withTimezone: true }).defaultNow().notNull(),
});

export const scanRecords = pgTable("scan_records", {
  id: serial("id").primaryKey(),
  symbol: text("symbol").notNull(),
  timeframe: text("timeframe").notNull(),
  dataSource: text("data_source").notNull(),
  status: text("status").notNull(),
  strategyId: text("strategy_id"),
  variant: text("variant"),
  direction: text("direction"),
  candleCount: integer("candle_count").notNull(),
  payload: jsonb("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
