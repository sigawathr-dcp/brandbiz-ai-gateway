"""Provision audit_log partitions for July 2026 through December 2027

Revision ID: 0003_audit_partitions
Revises: 0002_consent_acknowledged
Create Date: 2026-06-06

"""
from typing import Sequence, Union

from alembic import op

revision: str = "0003_audit_partitions"
down_revision: Union[str, None] = "0002_consent_acknowledged"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Months to provision: (table_suffix, from, to)
_PARTITIONS = [
    ("2026_07", "2026-07-01", "2026-08-01"),
    ("2026_08", "2026-08-01", "2026-09-01"),
    ("2026_09", "2026-09-01", "2026-10-01"),
    ("2026_10", "2026-10-01", "2026-11-01"),
    ("2026_11", "2026-11-01", "2026-12-01"),
    ("2026_12", "2026-12-01", "2027-01-01"),
    ("2027_01", "2027-01-01", "2027-02-01"),
    ("2027_02", "2027-02-01", "2027-03-01"),
    ("2027_03", "2027-03-01", "2027-04-01"),
    ("2027_04", "2027-04-01", "2027-05-01"),
    ("2027_05", "2027-05-01", "2027-06-01"),
    ("2027_06", "2027-06-01", "2027-07-01"),
    ("2027_07", "2027-07-01", "2027-08-01"),
    ("2027_08", "2027-08-01", "2027-09-01"),
    ("2027_09", "2027-09-01", "2027-10-01"),
    ("2027_10", "2027-10-01", "2027-11-01"),
    ("2027_11", "2027-11-01", "2027-12-01"),
    ("2027_12", "2027-12-01", "2028-01-01"),
]


def upgrade() -> None:
    for suffix, from_date, to_date in _PARTITIONS:
        op.execute(f"""
            CREATE TABLE IF NOT EXISTS audit_log_{suffix}
                PARTITION OF audit_log
                FOR VALUES FROM ('{from_date}') TO ('{to_date}')
        """)


def downgrade() -> None:
    for suffix, _, _ in reversed(_PARTITIONS):
        op.execute(f"DROP TABLE IF EXISTS audit_log_{suffix}")
