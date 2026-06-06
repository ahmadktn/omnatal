"""add phone_hash to users

Revision ID: 20260605_add_phone_hash_to_users
Revises: 129f8b5ccd34
Create Date: 2026-06-05 14:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20260605_add_phone_hash_to_users"
down_revision: Union[str, Sequence[str], None] = "129f8b5ccd34"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("phone_hash", sa.String(), nullable=True)
    )
    op.create_index("ix_users_phone_hash", "users", ["phone_hash"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_phone_hash", table_name="users")
    op.drop_column("users", "phone_hash")
