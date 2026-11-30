# Key user flows

These are the end-to-end journeys that Playwright e2e tests must cover (see `docs/implementation/testing.md`). Each step names the feature (F-number) it exercises.

## U-1 Owner sets up an institute (day 1)
1. Signs in with email OTP (F-01) and completes the profile with DOB, which must be adult.
2. Creates the institute "Apex Classes": India, Asia/Kolkata, INR, English, JEE (F-02).
3. Invites two educators by email (F-03).
4. Creates batch "JEE 2028 Morning" and assigns Physics, Chemistry and Maths educators (F-04).
5. Copies the batch invite link and pastes it into the old WhatsApp group (F-05).
6. Sets the weekly timetable (F-08) and a fee plan of ₹60,000 in 3 instalments (F-12).

## U-2 A 16-year-old student joins
1. Opens the invite link, signs in, enters DOB, and the system detects a minor (F-01, F-05).
2. Enters a parent's email and sees "Waiting for your parent's consent" (F-06).
3. The parent opens the email link, signs in as an adult, confirms the relationship, accepts `service`, chooses `communications` yes and `ai_improvement` no (F-06).
4. The student now sees the timetable, content and tests for the batch.

## U-3 Educator's daily loop
1. Opens today's session and marks attendance in about 20 seconds (F-09).
2. Uploads the chapter PDF to the batch (F-10).
3. Asks the AI for 10 medium integer-type questions on "Rotational Motion – Moment of Inertia" (F-32).
4. Opens the review queue:
   - 1 draft is flagged "solver disagrees"; rejects it with `wrong_answer`.
   - Edits 2 solutions.
   - Approves the rest (F-31).
5. Builds tomorrow's 30-minute test from approved questions with the JEE Main preset (F-21).

## U-4 Student takes a test
1. Starts the test; the timer is server-authoritative (F-22).
2. Loses connectivity halfway, reopens, and resumes with answers intact.
3. Submits and sees the score, rank and topic accuracy after the window closes (F-23).
4. Receives a feedback note the educator approved (F-36).

## U-5 Doubt answered
1. The student photographs a problem and posts a doubt (F-34).
2. An AI draft appears in the educator's queue; the educator edits one line and approves.
3. The student sees the reply labelled "Answered by Mr. Sharma. Drafted with AI assistance."

## U-6 Parent sees progress and dues
1. Receives the weekly report email with a link to a read-only report (F-37).
2. Sees attendance 92%, last two test scores, and ₹20,000 due on 10 Jan (F-12).
3. Pays by UPI using the QR; an admin records the payment and a receipt is available (F-12).

## U-7 Data rights
1. A parent withdraws `ai_improvement` for their child; the child's past corrections become ineligible (F-06).
2. A student downloads their data export (F-13).
3. An ex-student requests erasure; the owner processes it, personal fields are anonymised, and fee records are kept as required (F-13).

## U-8 Budget guard
1. The institute reaches 100% of its monthly AI budget.
2. AI buttons show "AI budget reached for this month"; the owner gets an email (F-39).
