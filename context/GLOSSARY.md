# GLOSSARY

| Term | Meaning |
| --- | --- |
| **Institute** | A tenant: a coaching centre, school or solo tutor's business. All data belongs to one institute. Table `institutes`. |
| **Owner** | Institute role with full control, including billing, members, data requests and audit log. |
| **Admin** | Institute role that manages batches, students, fees and content, but not ownership or billing. |
| **Educator** | Teaches one or more batches. Creates content, homework and tests, and handles doubts for their batches. |
| **Assistant** | Helps educators (attendance, fee recording, first-pass review). Can check homework and triage doubts; publishing replies needs the institute setting. |
| **Student** | Enrolled learner. Often a minor (below the compliance profile's minor age, 18 by default). |
| **Parent / guardian** | Adult linked to a student. Gives consent for minors and receives reports. |
| **Batch** | A group of students taught together for an exam and period, e.g. "JEE 2028 Morning". The core unit of the product. |
| **Session** | One scheduled class of a batch (date, time, topic). Attendance is per session. |
| **Syllabus / topic tree** | Exam → subject → chapter → topic hierarchy (seeded for JEE Main and Advanced). Questions, content and analytics are tagged to topics. |
| **Question bank** | An institute's reusable questions. Types: `mcq_single`, `mcq_multi`, `integer`, `numeric`, `short_answer`. |
| **Test** | A timed set of questions with a marking scheme, given to one or more batches. |
| **Attempt** | One student's sitting of a test. |
| **Marking scheme** | Marks for correct, wrong and unanswered answers, plus partial-marking rules. Presets: JEE Main, JEE Advanced, custom. |
| **Doubt** | A question a student asks outside class (text and/or photo). Posted against a specific homework question, test question, session or topic, with "what I tried". Handled by an educator from the doubt inbox. |
| **Doubt group** | Doubts on the same target (e.g. homework Q7), shown as one inbox item with a student count. |
| **Me too** | A student joining an existing doubt instead of posting a duplicate. |
| **Answer bank** | All past educator replies and solutions, searchable and reusable. |
| **Hint ladder** | Educator-written hints for a homework question (hint 1 → hint 2 → full solution), unlocked in order after an attempt. |
| **Next-class brief** | Pre-class summary: top doubt groups, falling topics, low-scoring homework, quiet strugglers. |
| **Signal** | A rule-based flag with a stated reason (weak topic, at risk). |
| **Layer 1 / 2 / 3** | Rules and indexed queries (default) / our own small models (optional) / LLM API (optional, off). ADR-0010. |
| **Label** | An educator decision (grade given, suggestion accepted or rejected) usable to retrain our own models, with consent. |
| **Compliance profile** | Per-country privacy settings (minor age, notice languages, breach deadline) resolved from `institutes.country`. ADR-0011. |
| **Training-eligible** | A label that may enter a retraining dataset. Requires consent, de-identification, and the institute's agreement. |
| **Data fiduciary / processor** | DPDP roles. The institute is usually the fiduciary for its students' data. GurukulOS is its processor, and a fiduciary itself for its own purposes (e.g. model improvement). |
| **Notice version** | A published privacy notice text. Each consent record points to the version shown. |
| **Minor units** | Integer money amounts (paise for INR). ₹1,500.00 is stored as `150000`. |
