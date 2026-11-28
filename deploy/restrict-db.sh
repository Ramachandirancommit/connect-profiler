#!/bin/sh
set -eu
case "$MYSQL_USER" in ''|*[!a-zA-Z0-9_]*) echo 'MYSQL_USER must be an SQL identifier' >&2; exit 1;; esac
case "$MYSQL_DATABASE" in ''|*[!a-zA-Z0-9_]*) echo 'MYSQL_DATABASE must be an SQL identifier' >&2; exit 1;; esac
MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --protocol=socket -uroot <<SQL
REVOKE ALL PRIVILEGES, GRANT OPTION FROM '$MYSQL_USER'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON \`$MYSQL_DATABASE\`.* TO '$MYSQL_USER'@'%';
SQL
