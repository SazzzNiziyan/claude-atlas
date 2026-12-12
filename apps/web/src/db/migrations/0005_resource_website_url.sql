-- Migration 0005: Separate Project Website URL on Resources (tools.website_url)
-- Safe, nullable additive migration preserving all existing official_url, repo_url, and docs_url values.

ALTER TABLE tools
  ADD COLUMN IF NOT EXISTS website_url text;
