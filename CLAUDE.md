# CLAUDE.md — GariPro Referral Frontend

Next.js 16 / React 19 / TypeScript app for the GariPro instructor-referral platform. A **separate system** from amerxi and the LMS: own repo, own backend (`garipro-referral-backend`, port 3610), own dev port 3611. It uses the amerxi theme, tokens and component patterns with no departure.

## Coding Patterns (single source of truth)

All coding patterns and non-negotiable rules (no `any`, CSS Modules only, `[ModuleName]` console tags, pure service functions that never import each other, component folder structure, the colour system) are maintained in the instructions below. They are the amerxi standards with the Phaser and town-board parts removed. Follow them exactly:

@.github/copilot-instructions.md

**Known difference from amerxi:** amerxi services never throw because they read localStorage. Here the services call the Go backend; a failure throws `ApiError` and each domain has an `*Errors.ts` classifier. Everything else in the instructions applies as written.

When the backend's response shape and a frontend type disagree, the backend wins and the type changes.

## RIPER Protocol

Work is driven with the RIPER-5 workflow (Research, Innovate, Plan, Execute, Review), invoked with `/riper <mode>`.
- While a RIPER session is active, begin every response with `[MODE: <NAME>]`.
 - Playwright and other live browser checks belong to REVIEW mode and run only when the user asks for them; EXECUTE runs static checks only (build, vet, tests, tsc, lint).
- Never write or edit code outside EXECUTE mode. EXECUTE implements only the approved checklist; any deviation returns to PLAN.
- The state, the approved checklist and the decisions for this system are kept in the LMS repo's `memory_bank/` (`state.md`, `activeContext.md`, `progress.md`) while both projects are worked from one session.

## Verification

Before a change is called done: `npx tsc --noEmit`, `npm run lint`, `npm run lint:css`, `npm run test:api`, `npm run build`. UI changes are also checked in a real browser (Playwright is available from the amerxi install).
