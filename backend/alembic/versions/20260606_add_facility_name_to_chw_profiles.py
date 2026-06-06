"""add facility_name to chw_profiles

Revision ID: 20260606_add_facility_name
Revises: 20260606_backfill_phone_hashes
Create Date: 2026-06-06 14:15:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '20260606_add_facility_name'
down_revision: Union[str, Sequence[str], None] = '20260606_backfill_phone_hashes'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('chw_profiles', sa.Column('facility_name', sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column('chw_profiles', 'facility_name')
