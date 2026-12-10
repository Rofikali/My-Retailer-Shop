#!/bin/sh
set -eu
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<'SQL'
\getenv dev_password RETAILSHOP_DEV_PASSWORD
\getenv test_password RETAILSHOP_TEST_PASSWORD
CREATE ROLE shop_dev LOGIN PASSWORD :'dev_password';
CREATE ROLE shop_test LOGIN PASSWORD :'test_password';
CREATE DATABASE retailshop OWNER shop_dev;
CREATE DATABASE retailshop_test OWNER shop_test;
REVOKE CONNECT ON DATABASE retailshop FROM PUBLIC;
REVOKE CONNECT ON DATABASE retailshop_test FROM PUBLIC;
SQL
