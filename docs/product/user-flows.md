# Key user flows

These are the end-to-end journeys that Playwright e2e tests must cover (see `docs/implementation/testing.md`). Each step names the feature (F-number) it exercises.

## U-1 Owner sets up an institute (day 1)
1. Signs in with phone OTP or email + password (F-01) and completes the profile with DOB, which must be adult.
2. Creates the institute "Apex Classes": India, Asia/Kolkata, INR, English, JEE (F-02).
3. Invites two educators with invite links shared on WhatsApp (F-03).
4. Creates batch "JEE 2028 Morning" and assigns Physics, Chemistry and Maths educators (F-04).
5. Copies the batch invite link and pastes it into the old WhatsApp group (F-05).
6. Sets the weekly timetable (F-08) and a fee plan of ₹60,000 in 3 instalments (F-12).

## U-2 A 16-year-old student joins
1. Opens the invite link, signs in, enters DOB, and the system detects a minor (F-01, F-05).
2. Enters a parent's phone number or email and sees "Waiting for your parent's consent" (F-06).
3. The parent opens the link, signs in as an adult, confirms the relationship, accepts `service`, chooses `communications` yes and `ai_improvement` no (F-06).
4. The student now sees the timetable, content and tests for the batch.

## U-3 Educator's daily loop
1. Opens today's session and marks attendance in about 20 seconds (F-09).
2. Reads the next-class brief: 14 students stuck on homework Q7, "Moment of Inertia" accuracy down from 68% to 41%, 3 quiet strugglers (F-32).
3. Spends the first 10 minutes of class on Q7 and marks the doubt group "covered in class" (F-31).
4. Assigns tonight's homework of 8 bank questions with hint ladders (F-33).

## U-4 Student takes a test
1. Starts the test; the timer is server-authoritative (F-22).
2. Loses connectivity halfway, reopens, and resumes with answers intact.
3. Submits and sees the score, rank and topic accuracy after the window closes (F-23).

## U-5 Doubt handled
1. A student is stuck on homework Q4. Opening "Ask a doubt" shows that 6 classmates already asked about Q4, so they tap "Me too" (F-30).
2. Another student asks about Q9 with a photo of their working and a "what I tried" note.
3. The educator's inbox shows Q4 (7 students) at the top. They record one 40-second voice note and it reaches all 7 (F-31).
4. For Q9, the answer bank suggests last year's reply to the same question; the educator taps reuse, edits one line and sends (F-35).
5. One student taps "Still confused", and the doubt comes back flagged for one-on-one help.

## U-6 Parent sees progress and dues
1. Receives the weekly report email with a link to a read-only report (F-37).
2. Sees attendance 92%, last two test scores, and ₹20,000 due on 10 Jan (F-12).
3. Pays by UPI using the QR; an admin records the payment and a receipt is available (F-12).

## U-7 Data rights
1. A parent withdraws `ai_improvement` for their child; the child's data is excluded from future label exports (F-06).
2. A student downloads their data export (F-13).
3. An ex-student requests erasure; the owner processes it, personal fields are anonymised, and fee records are kept as required (F-13).

## U-8 Homework checking
1. The educator opens homework Q3 in column view; the objective parts are already auto-graded (F-34).
2. They scroll 60 typed answers, marking each with keyboard shortcuts, and add one comment.
3. With Layer 2 enabled, "likely correct" badges appear on some answers; the educator accepts or overrides them, and each decision is logged as a label (F-38).
