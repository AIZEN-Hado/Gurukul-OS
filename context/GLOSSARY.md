# GLOSSARY

| Term | Meaning |
| --- | --- |
| **Institute** | A tenant: a coaching centre, school or solo tutor's business. All data belongs to one institute. Table `institutes`. |
| **Owner** | Institute role with full control, including billing, members, data requests and audit log. |
| **Admin** | Institute role that manages batches, students, fees and content, but not ownership or billing. |
| **Educator** | Teaches one or more batches. Creates content and tests, and reviews AI drafts for their batches. |
| **Assistant** | Helps educators (attendance, fee recording, first-pass review). Cannot publish AI drafts unless allowed by setting. |
| **Student** | Enrolled learner. Often a minor (under 18). |
| **Parent / guardian** | Adult linked to a student. Gives consent for minors and receives reports. |
| **Batch** | A group of students taught together for an exam and period, e.g. "JEE 2028 Morning". The core unit of the product. |
| **Session** | One scheduled class of a batch (date, time, topic). Attendance is per session. |
| **Syllabus / topic tree** | Exam → subject → chapter → topic hierarchy (seeded for JEE Main and Advanced). Questions, content and analytics are tagged to topics. |
| **Question bank** | An institute's reusable questions. Types: `mcq_single`, `mcq_multi`, `integer`, `numeric`, `short_answer`. |
| **Test** | A timed set of questions with a marking scheme, given to one or more batches. |
| **Attempt** | One student's sitting of a test. |
| **Marking scheme** | Marks for correct, wrong and unanswered answers, plus partial-marking rules. Presets: JEE Main, JEE Advanced, custom. |
| **Doubt** | A question a student asks outside class (text and/or photo). Answered by an educator, possibly from an AI draft. |
| **AI draft** | Any model output. Stored in `ai_drafts` with status `pending` → `approved` / `edited` / `rejected`. Never shown to students until approved. |
| **Review queue** | Educator screen listing pending AI drafts. |
| **Correction** | The difference between an AI draft and what the educator approved, plus a reason tag. The raw material of the moat. |
| **Training-eligible** | A correction that may enter a training dataset. Requires consent, de-identification, and the institute's agreement. |
| **Solver check** | A second, independent model call that solves a generated question. If its answer disagrees with the draft's answer, the draft is flagged. |
| **Data fiduciary / processor** | DPDP roles. The institute is usually the fiduciary for its students' data. GurukulOS is its processor, and a fiduciary itself for its own purposes (e.g. model improvement). |
| **Notice version** | A published privacy notice text. Each consent record points to the version shown. |
| **Minor units** | Integer money amounts (paise for INR). ₹1,500.00 is stored as `150000`. |
