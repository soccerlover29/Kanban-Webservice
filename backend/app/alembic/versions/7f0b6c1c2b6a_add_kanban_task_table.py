"""Rename task description to blocked_reason

Revision ID: 7f0b6c1c2b6a
Revises: 5e7d654e8eaa
Create Date: 2026-08-20 10:55:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "7f0b6c1c2b6a"
down_revision = "5e7d654e8eaa"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "task",
        sa.Column("blocked_reason", sa.String(length=1024), nullable=True),
    )
    op.execute('UPDATE task SET blocked_reason = description WHERE description IS NOT NULL')
    op.drop_column("task", "description")


def downgrade():
    op.add_column(
        "task",
        sa.Column("description", sa.String(length=1024), nullable=True),
    )
    op.execute(
        "UPDATE task SET description = blocked_reason WHERE blocked_reason IS NOT NULL"
    )
    op.drop_column("task", "blocked_reason")
