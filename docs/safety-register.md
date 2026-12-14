# Safety and privacy register

| Area | Current position | Required before production use |
|---|---|---|
| Location | No GPS permission requested; city is selected manually | Consent, purpose limitation, location minimisation, deletion and privacy UX |
| RSVP identity | Random browser-session UUID; not an authenticated user | Authentication, authorisation, abuse limits and retention policy |
| Demo data | Six synthetic events in staging only; rows carry `is_demo=1` | Verified event/organizer onboarding and moderation |
| Production D1 | Schema only; no demo rows | Backup/restore exercise, data retention and POPIA review |
| Data residency | D1 resources report APAC residency | Review cross-border transfer and POPIA requirements before storing personal data |
| Authentication | Not implemented in this slice | Secure sessions, verification, recovery, rate limits and audit |
| Age safety | Age restriction is displayed as event metadata only | Age gate/verification and event policy enforcement |
| Ticketing | Informational ticket mode/price only | Verified ticket vendor flow; no payment processing in this slice |

Never load real user data, precise coordinates or credentials into the test databases. Staging data is synthetic and production remains empty until an explicitly approved test.
