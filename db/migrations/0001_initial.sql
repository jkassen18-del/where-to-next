CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, avatar_url TEXT,
  dob TEXT, city TEXT, home_city TEXT, secondary_city TEXT, bio TEXT,
  is_email_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_email_verified IN (0,1)),
  is_phone_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_phone_verified IN (0,1)),
  phone TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted')),
  ghost_mode INTEGER NOT NULL DEFAULT 0 CHECK (ghost_mode IN (0,1))
);
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE
  CHECK (name IN ('user','verified_user','planner','promoter','dj','venue','moderator','admin'))
);
CREATE TABLE IF NOT EXISTS user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  granted_by TEXT REFERENCES users(id), revoked_at TEXT,
  PRIMARY KEY (user_id, role_id, granted_at)
);
CREATE TABLE IF NOT EXISTS role_applications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_role TEXT NOT NULL CHECK (requested_role IN ('planner','promoter','dj','venue')),
  application_data TEXT NOT NULL CHECK (json_valid(application_data)),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewer_id TEXT REFERENCES users(id), reviewer_notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS permissions (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
CREATE TABLE IF NOT EXISTS interests (
  id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, category TEXT NOT NULL, slug TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS user_interests (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  interest_id TEXT NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, interest_id)
);
CREATE TABLE IF NOT EXISTS venues (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL,
  province TEXT NOT NULL, lat REAL, lng REAL, geocoded_at TEXT,
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0,1)),
  created_by TEXT REFERENCES users(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT, start_at TEXT NOT NULL, end_at TEXT,
  timezone TEXT NOT NULL DEFAULT 'Africa/Johannesburg',
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE RESTRICT,
  organizer_id TEXT REFERENCES users(id),
  age_restriction TEXT NOT NULL DEFAULT '18' CHECK (age_restriction IN ('18','21','all')),
  ticket_mode TEXT NOT NULL DEFAULT 'confirmation_only'
    CHECK (ticket_mode IN ('in_app','external_link','free_entry','confirmation_only')),
  external_ticket_url TEXT, price_zar INTEGER NOT NULL DEFAULT 0 CHECK (price_zar >= 0),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1)),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','pending_review','published','cancelled','completed')),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (ticket_mode <> 'external_link' OR external_ticket_url IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS event_interests (
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  interest_id TEXT NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, interest_id)
);
CREATE TABLE IF NOT EXISTS event_tickets (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT, tier_name TEXT NOT NULL,
  price_zar INTEGER NOT NULL CHECK (price_zar >= 0),
  status TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved','purchased','refunded','transferred','checked_in')),
  qr_token TEXT NOT NULL UNIQUE, qr_rotating_seed TEXT NOT NULL, purchased_at TEXT,
  checked_in_at TEXT, checked_in_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS event_attendance_confirmations (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('bought_in_app','bought_externally','already_had_ticket','will_buy_at_door','confirming_only')),
  uploaded_ticket_url TEXT, confirmed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at TEXT, UNIQUE (event_id, user_id)
);
CREATE TABLE IF NOT EXISTS ticket_wallet_items (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('in_app','external_upload','confirmation')),
  source_id TEXT NOT NULL, display_name TEXT NOT NULL,
  event_snapshot TEXT NOT NULL CHECK (json_valid(event_snapshot)),
  expires_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ticket_transfers (
  id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES event_tickets(id) ON DELETE RESTRICT,
  from_user_id TEXT NOT NULL REFERENCES users(id), to_user_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','revoked','expired')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, accepted_at TEXT,
  CHECK (from_user_id <> to_user_id)
);
CREATE TABLE IF NOT EXISTS friendships (
  id TEXT PRIMARY KEY, user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','blocked')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (user_a <> user_b), UNIQUE (user_a, user_b)
);
CREATE TABLE IF NOT EXISTS event_shares (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  from_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  to_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  share_token_hash TEXT, channel TEXT NOT NULL CHECK (channel IN ('whatsapp','link','in_app')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (to_user_id IS NOT NULL OR share_token_hash IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS xp_events (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('ticket_purchase','check_in','friend_invite_accepted','first_event_of_week','report_upheld')),
  source_id TEXT, amount INTEGER NOT NULL, vested_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS xp_ledger (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_total INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_total >= 0),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS user_levels (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  level INTEGER NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 50),
  rank_title TEXT NOT NULL DEFAULT 'Rookie',
  unlocked_deals TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(unlocked_deals)),
  computed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS deals (
  id TEXT PRIMARY KEY, level_required INTEGER NOT NULL CHECK (level_required BETWEEN 1 AND 50),
  description TEXT NOT NULL, discount_code TEXT, partner TEXT NOT NULL, expires_at TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, payload TEXT NOT NULL CHECK (json_valid(payload)),
  read_at TEXT, sent_at TEXT, channel TEXT NOT NULL CHECK (channel IN ('push','email','in_app'))
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('event','user','ticket')),
  target_id TEXT NOT NULL, reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','dismissed')),
  reviewed_by TEXT REFERENCES users(id), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT NOT NULL,
  metadata TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(metadata)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS check_in_verifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('gps_proximity','organizer_qr_scan','friend_co_checkin')),
  evidence TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(evidence)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Anonymous session IDs are used only for temporary test RSVPs. No PII or location is stored.
CREATE TABLE IF NOT EXISTS event_rsvps (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  guest_session_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'going' CHECK (status IN ('going','cancelled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (event_id, guest_session_id)
);

CREATE INDEX IF NOT EXISTS idx_events_status_start ON events(status, start_at);
CREATE INDEX IF NOT EXISTS idx_events_venue ON events(venue_id);
CREATE INDEX IF NOT EXISTS idx_events_organizer ON events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_event_interests_interest ON event_interests(interest_id, event_id);
CREATE INDEX IF NOT EXISTS idx_rsvps_session_status ON event_rsvps(guest_session_id, status);
CREATE INDEX IF NOT EXISTS idx_tickets_user_status ON event_tickets(user_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_sent ON notifications(user_id, sent_at);
CREATE INDEX IF NOT EXISTS idx_audit_target ON audit_log(target_type, target_id, created_at);