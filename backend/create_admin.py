"""Create a new approved owner locally. Never promote a public signup by email."""
from getpass import getpass

from pydantic import EmailStr, TypeAdapter

from database import Base, SessionLocal, engine
import models
from utils.auth import get_password_hash


def create_owner(db, email, password):
    email = TypeAdapter(EmailStr).validate_python(email.strip())
    if len(password) < 12 or len(password.encode()) > 72:
        raise ValueError("Use at least 12 characters and at most 72 UTF-8 bytes.")
    if db.query(models.User).filter(models.User.email == email).first():
        raise ValueError("Address already registered. No existing account was modified.")
    owner = models.User(name="Administrator", email=email, password=get_password_hash(password),
                        role="super_admin", is_approved=True)
    db.add(models.Cart(user=owner))
    db.commit()


if __name__ == "__main__":
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        create_owner(db, input("New owner email: "), getpass("New password: "))
    print("Owner created.")
