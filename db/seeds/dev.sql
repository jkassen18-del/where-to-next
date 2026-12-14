-- DEV/STAGING ONLY. These records are marked is_demo=1. Never run in production.
INSERT OR IGNORE INTO interests (id,name,category,slug) VALUES
  ('demo-i-amapiano','Amapiano','Music','amapiano'),
  ('demo-i-house','House','Music','house'),
  ('demo-i-live','Live music','Music','live-music'),
  ('demo-i-afro','Afrobeats','Music','afrobeats'),
  ('demo-i-day','Day party','Event','day-party');

INSERT OR IGNORE INTO venues (id,name,address,city,province) VALUES
  ('demo-v-sandton','Demo Venue — Sandton','Test address, Sandton','Johannesburg','Gauteng'),
  ('demo-v-maboneng','Demo Venue — Maboneng','Test address, Maboneng','Johannesburg','Gauteng'),
  ('demo-v-rosebank','Demo Venue — Rosebank','Test address, Rosebank','Johannesburg','Gauteng'),
  ('demo-v-pta','Demo Venue — Hatfield','Test address, Hatfield','Pretoria','Gauteng'),
  ('demo-v-cpt','Demo Venue — CBD','Test address, City Centre','Cape Town','Western Cape'),
  ('demo-v-db','Demo Venue — Umhlanga','Test address, Umhlanga','Durban','KwaZulu-Natal');

INSERT OR IGNORE INTO events
  (id,title,description,start_at,end_at,timezone,venue_id,age_restriction,ticket_mode,price_zar,status,is_demo)
VALUES
  ('wtn-demo-jhb-01','Amapiano After Dark','A staging-only sample event for testing discovery, event details and RSVPs.',strftime('%Y-%m-%dT20:00:00+02:00','now','+2 days'),strftime('%Y-%m-%dT23:30:00+02:00','now','+2 days'),'Africa/Johannesburg','demo-v-sandton','18','confirmation_only',0,'published',1),
  ('wtn-demo-jhb-02','The House Files','A staging-only sample night with a long-form house music set.',strftime('%Y-%m-%dT19:30:00+02:00','now','+3 days'),strftime('%Y-%m-%dT23:45:00+02:00','now','+3 days'),'Africa/Johannesburg','demo-v-maboneng','18','confirmation_only',0,'published',1),
  ('wtn-demo-jhb-03','Jazz in the Garden','A staging-only sample event for testing a different music category.',strftime('%Y-%m-%dT16:00:00+02:00','now','+4 days'),strftime('%Y-%m-%dT20:00:00+02:00','now','+4 days'),'Africa/Johannesburg','demo-v-rosebank','all','free_entry',0,'published',1),
  ('wtn-demo-pta-01','Pretoria After Hours','A staging-only sample event in Pretoria.',strftime('%Y-%m-%dT20:00:00+02:00','now','+3 days'),strftime('%Y-%m-%dT23:30:00+02:00','now','+3 days'),'Africa/Johannesburg','demo-v-pta','18','confirmation_only',0,'published',1),
  ('wtn-demo-cpt-01','Golden Hour Social','A staging-only sample daytime event in Cape Town.',strftime('%Y-%m-%dT15:00:00+02:00','now','+5 days'),strftime('%Y-%m-%dT19:00:00+02:00','now','+5 days'),'Africa/Johannesburg','demo-v-cpt','18','confirmation_only',0,'published',1),
  ('wtn-demo-db-01','Coastline Sessions','A staging-only sample music event in Durban.',strftime('%Y-%m-%dT19:00:00+02:00','now','+6 days'),strftime('%Y-%m-%dT23:30:00+02:00','now','+6 days'),'Africa/Johannesburg','demo-v-db','18','confirmation_only',0,'published',1);

INSERT OR IGNORE INTO event_interests (event_id,interest_id) VALUES
  ('wtn-demo-jhb-01','demo-i-amapiano'),
  ('wtn-demo-jhb-01','demo-i-afro'),
  ('wtn-demo-jhb-02','demo-i-house'),
  ('wtn-demo-jhb-03','demo-i-live'),
  ('wtn-demo-pta-01','demo-i-amapiano'),
  ('wtn-demo-cpt-01','demo-i-day'),
  ('wtn-demo-db-01','demo-i-house');