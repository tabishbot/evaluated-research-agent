/**
 * Seed Knowledge Base Script
 *
 * Reads all markdown files from /knowledge directory, generates embeddings
 * using Gemini text-embedding-004, and inserts them into the knowledge_docs
 * table in Supabase (pgvector).
 *
 * Usage:
 *   npx tsx scripts/seed-knowledge.ts
 *
 * Requirements:
 *   - .env.local must have GOOGLE_GENERATIVE_AI_API_KEY, SUPABASE_SERVICE_ROLE_KEY,
 *     and NEXT_PUBLIC_SUPABASE_URL set
 *   - knowledge_docs table must exist in Supabase (from schema.sql)
 *   - tsx must be installed: npx tsx (uses project's typescript)
 */

import { readFileSync, readdirSync } from 'fs';
import { join, basename } from 'path';
import { createClient } from '@supabase/supabase-js';

// --- Configuration ---
const KNOWLEDGE_DIR = join(__dirname, '..', 'knowledge');
const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_DIMENSIONS = 768; // Request reduced dimensions to match VECTOR(768) in DB
const BATCH_SIZE = 5; // Gemini embedding API supports batching
const DELAY_MS = 1000; // Rate limit safety delay between batches

// --- Load environment variables ---
// Since we're running outside Next.js, load .env.local manually
import { config } from 'dotenv';
config({ path: join(__dirname, '..', '.env.local') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GEMINI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}
if (!GEMINI_API_KEY) {
  console.error('❌ Missing GOOGLE_GENERATIVE_AI_API_KEY in .env.local');
  process.exit(1);
}

// Use service role key to bypass RLS
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// --- Types ---
interface KnowledgeDoc {
  title: string;
  content: string;
  category: string;
  filename: string;
}

// --- Helper: Read markdown files ---
function loadKnowledgeDocs(): KnowledgeDoc[] {
  const files = readdirSync(KNOWLEDGE_DIR).filter((f) => f.endsWith('.md'));
  console.log(`📂 Found ${files.length} markdown files in knowledge/`);

  return files.map((filename) => {
    const filepath = join(KNOWLEDGE_DIR, filename);
    const content = readFileSync(filepath, 'utf-8');

    // Extract title from first # heading
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : basename(filename, '.md');

    // Derive category from filename
    const category = basename(filename, '.md').replace(/-/g, ' ');

    return { title, content, category, filename };
  });
}

// --- Helper: Generate embeddings via Gemini API ---
async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:batchEmbedContents?key=${GEMINI_API_KEY}`;

  const requests = texts.map((text) => ({
    model: `models/${EMBEDDING_MODEL}`,
    content: { parts: [{ text: text.slice(0, 10000) }] }, // Limit to 10K chars
    taskType: 'RETRIEVAL_DOCUMENT',
    outputDimensionality: EMBEDDING_DIMENSIONS,
  }));

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini Embedding API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.embeddings.map((e: { values: number[] }) => e.values);
}

// --- Helper: Delay ---
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Main Seed Function ---
async function seedKnowledgeBase() {
  console.log('🚀 Starting knowledge base seeding...\n');

  // 1. Load documents
  const docs = loadKnowledgeDocs();
  if (docs.length === 0) {
    console.error('❌ No markdown files found in knowledge/');
    process.exit(1);
  }

  // 2. Clear existing knowledge docs (fresh seed)
  console.log('🗑️  Clearing existing knowledge_docs...');
  const { error: deleteError } = await supabase
    .from('knowledge_docs')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows

  if (deleteError) {
    console.error('❌ Failed to clear knowledge_docs:', deleteError.message);
    process.exit(1);
  }
  console.log('   ✓ Cleared\n');

  // 3. Process in batches
  let inserted = 0;
  let failed = 0;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(docs.length / BATCH_SIZE);

    console.log(`📦 Batch ${batchNum}/${totalBatches} (${batch.length} docs):`);

    try {
      // Generate embeddings for this batch
      const texts = batch.map((doc) => `${doc.title}\n\n${doc.content}`);
      const embeddings = await generateEmbeddings(texts);

      // Insert into Supabase
      const rows = batch.map((doc, idx) => ({
        title: doc.title,
        content: doc.content,
        category: doc.category,
        embedding: JSON.stringify(embeddings[idx]),
      }));

      const { error: insertError } = await supabase
        .from('knowledge_docs')
        .insert(rows);

      if (insertError) {
        console.error(`   ❌ Insert failed:`, insertError.message);
        failed += batch.length;
      } else {
        batch.forEach((doc) => console.log(`   ✓ ${doc.title}`));
        inserted += batch.length;
      }
    } catch (error) {
      console.error(`   ❌ Batch failed:`, error instanceof Error ? error.message : error);
      failed += batch.length;
    }

    // Rate limit delay between batches
    if (i + BATCH_SIZE < docs.length) {
      await delay(DELAY_MS);
    }
  }

  // 4. Summary
  console.log('\n' + '='.repeat(50));
  console.log(`✅ Seeding complete!`);
  console.log(`   Inserted: ${inserted}/${docs.length}`);
  if (failed > 0) {
    console.log(`   Failed: ${failed}`);
  }

  // 5. Verify count
  const { count } = await supabase
    .from('knowledge_docs')
    .select('*', { count: 'exact', head: true });

  console.log(`   Total docs in DB: ${count}`);
  console.log('='.repeat(50));
}

// --- Run ---
seedKnowledgeBase().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
