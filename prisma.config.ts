import "dotenv/config";
import { defineConfig } from "prisma/config";

// Keep Prisma 7; use the direct/session connection for CLI operations.
const connection = process.env.DIRECT_URL || process.env.DATABASE_URL;
const url = connection ? new URL(connection) : undefined;
url?.searchParams.set("schema", "porcigestion");

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: url?.toString() },
  experimental: { externalTables: true },
  migrations: {
    path: "prisma/migrations",
    initShadowDb: `CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE IF NOT EXISTS auth.users (id uuid PRIMARY KEY);
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`,
  },
  // Supabase owns all these tables and enums. Never recreate/manage Auth with Prisma.
  // Refresh this inventory if Supabase adds objects before generating a migration.
  tables: {
    external: [
      "auth.audit_log_entries",
      "auth.custom_oauth_providers",
      "auth.flow_state",
      "auth.identities",
      "auth.instances",
      "auth.mfa_amr_claims",
      "auth.mfa_challenges",
      "auth.mfa_factors",
      "auth.mfa_recovery_code_sets",
      "auth.mfa_recovery_codes",
      "auth.oauth_authorizations",
      "auth.oauth_client_states",
      "auth.oauth_clients",
      "auth.oauth_consents",
      "auth.one_time_tokens",
      "auth.refresh_tokens",
      "auth.saml_providers",
      "auth.saml_relay_states",
      "auth.schema_migrations",
      "auth.scim_tokens",
      "auth.scim_users",
      "auth.sessions",
      "auth.sso_domains",
      "auth.sso_providers",
      "auth.users",
      "auth.webauthn_challenges",
      "auth.webauthn_credentials",
    ],
  },
  enums: {
    external: [
      "auth.aal_level",
      "auth.code_challenge_method",
      "auth.factor_status",
      "auth.factor_type",
      "auth.oauth_authorization_status",
      "auth.oauth_client_type",
      "auth.oauth_registration_type",
      "auth.oauth_response_type",
      "auth.one_time_token_type",
    ],
  },
});
