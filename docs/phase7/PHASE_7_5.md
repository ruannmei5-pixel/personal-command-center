# Phase 7.5 — AI Knowledge Search & Relevance

Search remains explicit and server-scoped to the signed-in user's synced Tasks, Notes, and Configs; permissions and source digests are verified on the backend when an item is approved for a chat message. No automatic upload or vector embeddings are added.

Changes: deterministic phrase/term relevance scoring; preset technical searches; grouped source counts; responsive search panel. No schema migration. No change to chat response shape.

Limitations: lexical relevance is not semantic/vector search; results are limited to latest 400 server records and first 8 matches; unknown synonyms and unsynced browser data will not be indexed. Sensitive excerpts require manual review.
