alter table profiles
  add column if not exists gmail_access_token  text,
  add column if not exists gmail_refresh_token text,
  add column if not exists gmail_token_expiry  bigint,
  add column if not exists gmail_email         text;
