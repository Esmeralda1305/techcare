#!/usr/bin/env bash
# Prueba schema.sql en un PostgreSQL temporal. Requiere psql y una base vacía:
#   PGDATABASE=techcare_test ./tests/sql/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
cat tests/sql/stub.sql supabase/schema.sql supabase/schema.sql tests/sql/rls.test.sql | psql -v ON_ERROR_STOP=1 -q -o /dev/null
echo "Pruebas SQL superadas."
