// Privacy notices per purpose (F-06). Each consent row records the version it was given under, so
// editing a notice never rewrites past consents: publish a new version instead.
//
// TODO (Q-8): every body below is a placeholder. The lawyer-reviewed text, in English and Hindi for
// India, replaces it before real students join.
import type { ConsentPurpose } from "../validators";

export type Notice = { purpose: ConsentPurpose; version: string; required: boolean; title: string; body: string };

export const NOTICES: Record<ConsentPurpose, Notice> = {
  service: {
    purpose: "service",
    version: "draft-2026-12-02",
    required: true,
    title: "Using GurukulOS with this institute",
    body: "PLACEHOLDER (Q-8): what the institute and GurukulOS do with this student's data to run classes, tests, attendance and fees.",
  },
  communications: {
    purpose: "communications",
    version: "draft-2026-12-02",
    required: false,
    title: "Emails and reports",
    body: "PLACEHOLDER (Q-8): announcements and weekly reports sent by email.",
  },
  ai_improvement: {
    purpose: "ai_improvement",
    version: "draft-2026-12-02",
    required: false,
    title: "Improving our own models",
    body: "PLACEHOLDER (Q-8): de-identified educator grading decisions used to improve GurukulOS's own models. Optional; it changes nothing else.",
  },
};

export const PURPOSES = Object.keys(NOTICES) as ConsentPurpose[];
