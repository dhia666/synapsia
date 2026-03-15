import { db } from "@workspace/db";
import { historyTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

function serializeItem(item: typeof historyTable.$inferSelect) {
  return {
    id: String(item.id),
    type: item.type,
    topic: item.topic,
    title: item.title,
    content: item.content as Record<string, unknown>,
    savedAt: item.savedAt.toISOString(),
  };
}

export const historyService = {
  async getAll() {
    const items = await db
      .select()
      .from(historyTable)
      .orderBy(historyTable.savedAt);

    return items.map(serializeItem).reverse();
  },

  async save(data: { type: string; topic: string; title: string; content: Record<string, unknown> }) {
    const [item] = await db
      .insert(historyTable)
      .values({
        type: data.type,
        topic: data.topic,
        title: data.title,
        content: data.content,
      })
      .returning();

    return serializeItem(item);
  },

  async delete(id: string) {
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      throw new Error(`Invalid history item ID: ${id}`);
    }
    await db.delete(historyTable).where(eq(historyTable.id, numericId));
  },
};
