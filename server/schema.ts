import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const rooms = sqliteTable("rooms", {
 id: text("id").primaryKey(), host: text("host").notNull(), guest: text("guest"),
 revision: integer("revision").notNull(), data: text("data").notNull(),
});
