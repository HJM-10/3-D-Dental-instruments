"""Initialize an already provisioned database using DATABASE_URL."""
from database import Base, engine
from alter_db import ensure_order_columns
import models


if __name__ == "__main__":
    Base.metadata.create_all(engine)
    ensure_order_columns(engine)
    print("Schema initialized.")
