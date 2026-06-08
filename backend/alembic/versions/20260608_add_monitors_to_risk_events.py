"""add monitors to risk events

Revision ID: 20260608_add_monitors
Revises: 20260606_add_facility_name
Create Date: 2026-06-08 12:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '20260608_add_monitors'
down_revision: Union[str, Sequence[str], None] = '20260606_add_facility_name'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('risk_events', sa.Column('monitors', sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column('risk_events', 'monitors')
