# Docs map

Read only what your task needs. Each task in `context/TASKS.md` names its docs.

| Doc | Read it when |
| --- | --- |
| [product/vision.md](product/vision.md) | You need the why: users, wedge, moat, non-goals |
| [product/features.md](product/features.md) | You are building a feature. Every F-number has acceptance criteria |
| [product/user-flows.md](product/user-flows.md) | You are building screens or end-to-end tests |
| [architecture/overview.md](architecture/overview.md) | First time in the codebase; system diagram and repo layout |
| [architecture/tech-stack.md](architecture/tech-stack.md) | Choosing or upgrading a library or service |
| [architecture/data-model.md](architecture/data-model.md) | Touching the Convex schema |
| [architecture/api.md](architecture/api.md) | Adding or changing Convex functions |
| [architecture/ai-system.md](architecture/ai-system.md) | Doubts, answer bank, homework checking, signals, and the optional model layers |
| [architecture/security.md](architecture/security.md) | Auth, roles, files, secrets, headers, rate limits |
| [compliance/privacy-core.md](compliance/privacy-core.md) | Personal data, consent, minors, deletion, breach, retention (all countries) |
| [compliance/dpdp.md](compliance/dpdp.md) | Extra rules for institutes in India |
| [implementation/roadmap.md](implementation/roadmap.md) | Planning; what each phase must deliver |
| [implementation/conventions.md](implementation/conventions.md) | Code style, git, commits, PRs |
| [implementation/testing.md](implementation/testing.md) | Writing tests |
| [implementation/deployment.md](implementation/deployment.md) | Deploying, schema changes, environments, backups |
| [setup/owner-checklist.md](setup/owner-checklist.md) | Any account, key or environment variable |
| [setup/local-development.md](setup/local-development.md) | Running the project on a laptop |
| [decisions/](decisions/) | Before re-deciding anything |
| [prompts/](prompts/) | Prompts the owner pastes to start or resume an agent |

## Developer docs from the template (`dev/`)

GurukulOS is built on the owner's SvelteKit + Convex + Better Auth template (ADR-0012). These docs explain the parts that came with it. They are kept as the template wrote them; where they say "the template", read "GurukulOS".

| Doc | Read it when |
| --- | --- |
| [dev/01-overview.md](dev/01-overview.md) | What the template contains and where it lives |
| [dev/02-getting-started.md](dev/02-getting-started.md) | Setup, env vars, first admin |
| [dev/03-auth.md](dev/03-auth.md) | How sign-in, sessions and route protection work; getting the user in Convex and Svelte |
| [dev/04-building-features.md](dev/04-building-features.md) | Adding tables, functions and pages: a worked example |
| [dev/05-configuration.md](dev/05-configuration.md) | Sign-in feature flags, providers, email, branding |
| [dev/06-phone-otp.md](dev/06-phone-otp.md) | Phone OTP channels: textbee, WhatsApp, Fast2SMS with DLT |
| [dev/07-email-verification.md](dev/07-email-verification.md) | Resend setup and the verification flow |
| [dev/08-environments-and-deployment.md](dev/08-environments-and-deployment.md) | Vercel + Convex pipeline, CI, staging vs production |
| [dev/09-testing.md](dev/09-testing.md) | Vitest and Playwright: running the e2e suite against dev |
