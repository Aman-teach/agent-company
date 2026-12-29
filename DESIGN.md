# DESIGN.md — Agent Company

## Design read
One screen answers: who is working, what needs Aman, and whether the company is earning enough to pay its agents.
Priority: agent graph, current job, approvals, salary pool, Todoist.
Direction: calm editorial operating room. Paper, ink, hairlines, one navy centre node.

## Refusals
No gradients, glassmorphism, neon glow, purple SaaS defaults, emoji icons, identical card grids, count strips, fake insight cards, heavy black type, or decorative animation.

## Rules
- Light only. Paper `#f7f7f4`, ink `#17202b`, hairline `#d9ddd8`.
- Colour only for status and money attention: sage = working/earned, amber = waiting/held, muted red = blocked, navy = selected centre node.
- Medium weights. Hierarchy from size, spacing and rules. Tabular numbers for revenue and Agent Credits.
- Graph first. Panels are ledgers and threads, not flooded cards.
- Soft tonal chips, 22-24px, small radius. Solid fill only for selected controls and Max node.
- Motion 150-250ms, transform/opacity only, only where state changes.
- Real names, agent faces and numbers only. No explanatory metadata labels in the UI.
- Every state designed: empty, not connected, loading, blocked, waiting, done.
- Phone: graph remains first, inspector below, no sideways scroll.
- Approvals show attachments first-class: title, type, creator, Open button, inline preview for image/PDF/website/form/Space where safe, fallback link for doc/sheet/file.
- Recent Max/Kai activity stays visible near the graph.
- Login is calm and private: one centred form, no company data before sign-in.
- Graph edges are smooth bezier curves with a subtle flowing pulse. Hover or selected-agent connections strengthen; unrelated edges dim. Respect reduced motion.
