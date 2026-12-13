from sqlalchemy import inspect


def ensure_order_columns(engine):
    """Keep existing orders readable after contact and courier fields were added."""
    with engine.begin() as connection:
        dialect = connection.dialect.name
        if dialect == "sqlite":
            connection.exec_driver_sql("BEGIN IMMEDIATE")
        existing = {column["name"] for column in inspect(connection).get_columns("orders")}
        guard = "IF NOT EXISTS " if dialect == "postgresql" else ""
        for column in ("contact_method", "contact_value", "shipping_carrier"):
            if column not in existing:
                connection.exec_driver_sql(f"ALTER TABLE orders ADD COLUMN {guard}{column} VARCHAR")


if __name__ == "__main__":
    from database import engine

    ensure_order_columns(engine)
