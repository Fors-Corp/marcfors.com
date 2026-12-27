/**
 * Bring rag_chunks in line with the documents: embed what is new, then delete
 * what is gone. Ids hash the content, so unchanged chunks are left alone and
 * Ask never reads an empty table while a deploy is running.
 */
import { createHash } from "node:crypto";

import { chunkDocument, type SeedDocument } from "./corpusDocs.js";

type Sql = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<Record<string, unknown>[]>;

export type SyncOptions = {
  sql: Sql;
  embed: (text: string) => Promise<number[]>;
  documents: SeedDocument[];
  modelId: string;
  dimensions: number;
  chunkSize: number;
  chunkOverlap: number;
};

export type SyncResult = { total: number; added: number; removed: number };

type Chunk = { id: string; content: string; sourcePath: string; index: number };

function chunkId(modelId: string, sourcePath: string, index: number, content: string): string {
  const digest = createHash("sha256").update(content).digest("hex");
  return createHash("sha256")
    .update(`${modelId}\n${sourcePath}\n${index}\n${digest}`)
    .digest("hex");
}

export async function syncIndex(options: SyncOptions): Promise<SyncResult> {
  const { sql, embed, documents, modelId, dimensions, chunkSize, chunkOverlap } = options;
  const chunks: Chunk[] = documents.flatMap((doc) => {
    const parts = chunkDocument(doc, chunkSize, chunkOverlap);
    if (parts.length === 0) throw new Error(`no extractable text for ${doc.sourcePath}`);
    return parts.map((content, index) => ({
      id: chunkId(modelId, doc.sourcePath, index, content),
      content,
      sourcePath: doc.sourcePath,
      index,
    }));
  });
  if (chunks.length === 0) throw new Error("nothing to index");

  const rows = await sql`SELECT id FROM rag_chunks WHERE embedding_model = ${modelId}`;
  const stored = new Set(rows.map((row) => String(row.id)));

  let added = 0;
  for (const chunk of chunks) {
    if (stored.has(chunk.id)) continue;
    const embedding = await embed(chunk.content);
    if (embedding.length !== dimensions) {
      throw new Error(`bad embedding dim ${embedding.length}`);
    }
    await sql`
      INSERT INTO rag_chunks (id, content, embedding, source_path, chunk_index, embedding_model)
      VALUES (
        ${chunk.id},
        ${chunk.content},
        ${`[${embedding.join(",")}]`}::vector,
        ${chunk.sourcePath},
        ${chunk.index},
        ${modelId}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    added += 1;
  }

  const wanted = new Set(chunks.map((chunk) => chunk.id));
  const stale = [...stored].filter((id) => !wanted.has(id));
  if (stale.length > 0) {
    await sql`
      DELETE FROM rag_chunks
      WHERE embedding_model = ${modelId} AND id = ANY(${stale})
    `;
  }
  return { total: chunks.length, added, removed: stale.length };
}
