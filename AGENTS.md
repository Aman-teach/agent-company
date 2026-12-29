# AGENTS.md

Aman is boss and final approver. Max is centre chief of staff. Kai is the only connected agent now, client-work manager under Aman and Max. Future agents connect to Max by role. Byron is a client outside the team graph.

Rules:
- Read DESIGN.md before UI work.
- No client contact, publish, delete, spending, or vidIQ from this app without Aman's explicit instruction.
- AI does not script for clients. Aman scripts and finalizes.
- Instructions to Kai route through Max for QA. Do not fake a direct Kai API.
- Salary is real rupees, funded only by recorded business revenue. No coins.
- Secrets only in local `.env`. Never commit tokens.
- Every job, message, approval, salary change and output writes an event.
- Keep scope stage-sized. Verify with typecheck, tests, build and screenshots.
