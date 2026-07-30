#!/usr/bin/env bash
set -euo pipefail

PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5432}"
PGDATABASE="${PGDATABASE:-wrabase}"
OWNER_USER="${OWNER_USER:-wrabase}"
OWNER_PASSWORD="${OWNER_PASSWORD:-wrabase_dev_password}"
APP_USER="${APP_USER:-wrabase_app}"
APP_PASSWORD="${APP_PASSWORD:-wrabase_app_dev_password}"

TENANT_A="aaaaaaaa-0000-0000-0000-000000000001"
TENANT_B="bbbbbbbb-0000-0000-0000-000000000002"
BRANCH_A="aaaaaaaa-0000-0000-0000-000000000011"
BRANCH_B="bbbbbbbb-0000-0000-0000-000000000022"

owner_psql() {
  PGPASSWORD="$OWNER_PASSWORD" psql -h "$PGHOST" -p "$PGPORT" -U "$OWNER_USER" -d "$PGDATABASE" -Atq -c "$1"
}

app_psql() {
  PGPASSWORD="$APP_PASSWORD" psql -h "$PGHOST" -p "$PGPORT" -U "$APP_USER" -d "$PGDATABASE" -Atq -c "$1"
}

cleanup() {
  owner_psql "DELETE FROM branch WHERE id IN ('$BRANCH_A','$BRANCH_B');" >/dev/null
  owner_psql "DELETE FROM tenant WHERE id IN ('$TENANT_A','$TENANT_B');" >/dev/null
}
trap cleanup EXIT

echo "Seeding two tenants + one branch each..."
owner_psql "INSERT INTO tenant (id, name, slug, \"updatedAt\") VALUES ('$TENANT_A','RLS Test A','rls-test-a-$$',now()), ('$TENANT_B','RLS Test B','rls-test-b-$$',now());" >/dev/null
owner_psql "INSERT INTO branch (id, \"tenantId\", name, code, \"updatedAt\") VALUES ('$BRANCH_A','$TENANT_A','Branch A','BA',now()), ('$BRANCH_B','$TENANT_B','Branch B','BB',now());" >/dev/null

echo "Checking tenant A only sees its own branch..."
RESULT_A=$(app_psql "SELECT set_config('app.current_tenant_id','$TENANT_A',false); SELECT id FROM branch;" | tail -1)
if [ "$RESULT_A" != "$BRANCH_A" ]; then
  echo "FAIL: tenant A session saw '$RESULT_A', expected only '$BRANCH_A'"
  exit 1
fi

echo "Checking tenant B only sees its own branch..."
RESULT_B=$(app_psql "SELECT set_config('app.current_tenant_id','$TENANT_B',false); SELECT id FROM branch;" | tail -1)
if [ "$RESULT_B" != "$BRANCH_B" ]; then
  echo "FAIL: tenant B session saw '$RESULT_B', expected only '$BRANCH_B'"
  exit 1
fi

echo "Checking no tenant context fails closed (must error, not silently succeed)..."
if app_psql "SELECT id FROM branch;" >/dev/null 2>&1; then
  echo "FAIL: query with no tenant context succeeded, expected an error"
  exit 1
fi

echo "Checking tenant A cannot write to tenant B's branch..."
UPDATED=$(app_psql "SELECT set_config('app.current_tenant_id','$TENANT_A',false); UPDATE branch SET name='HACKED' WHERE id='$BRANCH_B'; SELECT count(*) FROM branch WHERE id='$BRANCH_B' AND name='HACKED';" | tail -1)
if [ "$UPDATED" != "0" ]; then
  echo "FAIL: tenant A was able to modify tenant B's branch"
  exit 1
fi

echo "RLS smoke test passed."
