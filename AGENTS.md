# AGENTS.md

Aman is boss and final approver. Max is centre chief of staff. Kai is the only connected agent now, client-work manager under Aman and Max. Future agents connect to Max by role. Byron is a client outside the team graph.

Rules:
- Read DESIGN.md before UI work.
- No client contact, publish, delete, spending, or vidIQ from this app without Aman's explicit instruction.
- AI does not script for clients. Aman scripts and finalizes.
- Instructions to Kai route through Max for QA. Do not fake a direct Kai API.
- Salary uses Agent Credits (AC), a unique agent currency funded only by recorded business revenue. Revenue stays in rupees; ₹1 allocated to the pool equals 1 AC.
- Secrets only in local `.env`. Never commit tokens.
- Every job, message, approval, Agent Credits change and output writes an event.
- Show agent faces in the graph and inspector. Do not show explanatory metadata labels in the UI.
- Keep scope stage-sized. Verify with typecheck, tests, build and screenshots.
- Approval rule: nothing goes to Aman for approval without attached evidence/output when an output exists. Attach the actual report, website, form, PDF, Space, image, doc, sheet, file or link beside the approval so Aman can see it before deciding.
- Max proactively manages through the dashboard and Kai thread: update jobs, threads, outputs, approvals, attachments and events as work moves.
