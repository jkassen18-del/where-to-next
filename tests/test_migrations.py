import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "db" / "migrations"
SEED = ROOT / "db" / "seeds" / "dev.sql"


class MigrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.connection = sqlite3.connect(":memory:")
        cls.connection.execute("PRAGMA foreign_keys = ON")
        for migration in sorted(MIGRATIONS.glob("*.sql")):
            cls.connection.executescript(migration.read_text(encoding="utf-8"))

    @classmethod
    def tearDownClass(cls):
        cls.connection.close()

    def test_required_product_tables_exist(self):
        expected = {
            "users", "roles", "user_roles", "role_applications", "permissions",
            "role_permissions", "interests", "user_interests", "venues", "events",
            "event_interests", "event_tickets", "event_attendance_confirmations",
            "ticket_wallet_items", "ticket_transfers", "friendships", "event_shares",
            "xp_events", "xp_ledger", "user_levels", "deals", "notifications",
            "reports", "audit_log", "check_in_verifications", "event_rsvps"
        }
        actual = {row[0] for row in self.connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertTrue(expected.issubset(actual), f"Missing tables: {expected - actual}")

    def test_migrations_do_not_insert_demo_events(self):
        count = self.connection.execute("SELECT COUNT(*) FROM events").fetchone()[0]
        self.assertEqual(count, 0, "Demo data must not be part of shared migrations.")

    def test_query_indexes_exist(self):
        indexes = {row[0] for row in self.connection.execute("SELECT name FROM sqlite_master WHERE type='index'")}
        self.assertIn("idx_events_status_start", indexes)
        self.assertIn("idx_rsvps_session_status", indexes)

    def test_event_ticket_mode_is_constrained(self):
        self.connection.execute(
            "INSERT INTO venues (id,name,address,city,province) VALUES ('v1','Venue','Address','Johannesburg','Gauteng')"
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.connection.execute("""INSERT INTO events
              (id,title,start_at,venue_id,ticket_mode,status)
              VALUES ('e1','Invalid','2027-01-01T20:00:00+02:00','v1','unknown','published')""")

    def test_rsvp_is_unique_per_event_and_session(self):
        self.connection.execute(
            "INSERT INTO venues (id,name,address,city,province) VALUES ('v2','Venue 2','Address','Johannesburg','Gauteng')"
        )
        self.connection.execute("""INSERT INTO events
          (id,title,start_at,venue_id,ticket_mode,status)
          VALUES ('e2','Test','2027-01-01T20:00:00+02:00','v2','confirmation_only','published')""")
        self.connection.execute(
            "INSERT INTO event_rsvps (id,event_id,guest_session_id) VALUES ('r1','e2','00000000-0000-4000-8000-000000000001')"
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.connection.execute(
                "INSERT INTO event_rsvps (id,event_id,guest_session_id) VALUES ('r2','e2','00000000-0000-4000-8000-000000000001')"
            )

    def test_staging_seed_contains_only_synthetic_demo_events(self):
        connection = sqlite3.connect(":memory:")
        connection.execute("PRAGMA foreign_keys = ON")
        try:
            for migration in sorted(MIGRATIONS.glob("*.sql")):
                connection.executescript(migration.read_text(encoding="utf-8"))
            connection.executescript(SEED.read_text(encoding="utf-8"))
            total = connection.execute("SELECT COUNT(*) FROM events").fetchone()[0]
            demo = connection.execute("SELECT COUNT(*) FROM events WHERE is_demo = 1").fetchone()[0]
            users = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            self.assertEqual(total, 6)
            self.assertEqual(demo, 6)
            self.assertEqual(users, 0)
        finally:
            connection.close()


if __name__ == "__main__":
    unittest.main()
