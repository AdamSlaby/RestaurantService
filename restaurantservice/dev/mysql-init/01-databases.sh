create_database() {
  MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot <<SQL
CREATE DATABASE IF NOT EXISTS \`$1\`;
CREATE USER IF NOT EXISTS '$2'@'%' IDENTIFIED BY '$3';
GRANT ALL PRIVILEGES ON \`$1\`.* TO '$2'@'%';
SQL
}

create_database keycloakdb "$KEYCLOAK_DB_USERNAME" "$KEYCLOAK_DB_PASSWORD"
create_database newsdb "$NEWS_DB_USERNAME" "$NEWS_DB_PASSWORD"
create_database restaurantdb "$RESTAURANT_DB_USERNAME" "$RESTAURANT_DB_PASSWORD"
create_database employeedb "$EMPLOYEE_DB_USERNAME" "$EMPLOYEE_DB_PASSWORD"
create_database menudb "$MENU_DB_USERNAME" "$MENU_DB_PASSWORD"
create_database supplydb "$SUPPLY_DB_USERNAME" "$SUPPLY_DB_PASSWORD"
create_database orderdb "$ORDER_DB_USERNAME" "$ORDER_DB_PASSWORD"
