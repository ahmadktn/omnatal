"""backfill phone hashes

Revision ID: 20260606_backfill_phone_hashes
Revises: 20260605_add_phone_hash_to_users
Create Date: 2026-06-06 12:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import hashlib
import sys
import os

# Add the parent directory to sys.path so we can import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from app.utils.encryption import decrypt

# revision identifiers, used by Alembic.
revision: str = "20260606_backfill_phone_hashes"
down_revision: Union[str, Sequence[str], None] = "20260605_add_phone_hash_to_users"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    
    # 1. Fetch all users that have a null phone_hash
    result = bind.execute(sa.text("SELECT id, phone FROM users WHERE phone_hash IS NULL"))
    
    # 2. Compute hashes and update them
    for row in result:
        user_id = row[0]
        enc_phone = row[1]
        
        if enc_phone:
            # Decrypt the encrypted phone number
            phone = decrypt(enc_phone)
            # Hash it
            phone_hash = hashlib.sha256(phone.encode("utf-8")).hexdigest()
            
            # Update the row
            bind.execute(
                sa.text("UPDATE users SET phone_hash = :hash WHERE id = :id"),
                {"hash": phone_hash, "id": user_id}
            )

    # 3. Alter the column to be NOT NULL
    op.alter_column('users', 'phone_hash', nullable=False)


def downgrade() -> None:
    # To downgrade, we simply drop the NOT NULL constraint.
    # The populated hashes can safely remain.
    op.alter_column('users', 'phone_hash', nullable=True)
