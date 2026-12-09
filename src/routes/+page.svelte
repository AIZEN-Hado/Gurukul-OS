<script lang="ts">
  import { resolve } from "$app/paths";

  // What a teacher's board looks like on a weekday. Example content, not real data.
  const today = [
    { time: "7:30", period: "am", batch: "JEE 2028 Morning", lesson: "Physics: rotational motion", note: "38 of 41 here" },
    { time: "10:00", period: "am", batch: "JEE 2027 Droppers", lesson: "Maths: definite integrals", note: "Homework due" },
    { time: "5:30", period: "pm", batch: "Class 11 Foundation", lesson: "Chemistry: mole concept", note: "Brief ready" },
  ];

  const people = [
    {
      who: "Teachers",
      lines: [
        "Take attendance in one tap per student.",
        "See every doubt a batch asked, grouped so one answer reaches all of them.",
        "Get a short brief before each class: what was covered, who fell behind.",
      ],
    },
    {
      who: "Students",
      lines: [
        "Know where and when the next class is.",
        "Take tests, hand in homework and ask doubts from the same phone.",
        "Watch their own progress, chapter by chapter.",
      ],
    },
    {
      who: "Parents",
      lines: [
        "Agree to how their child's data is used before anything is shared.",
        "Get a plain report on attendance and marks.",
        "Pay fees by UPI and keep a printable receipt.",
      ],
    },
  ];

  const promises = [
    { head: "Teachers decide", body: "There is no AI chatting with students. Smart features help the teacher, and nothing a model writes reaches a student without a teacher approving it." },
    { head: "Fees go straight to you", body: "Parents pay the institute directly. GurukulOS never receives, holds or pools the money." },
    { head: "Built for students under 18", body: "A parent or guardian agrees before a minor's data is used, consent is asked for each purpose, and any family can ask for their data or have it erased." },
    { head: "Works on the phone they have", body: "Every screen is made for a small Android phone on a slow connection first, and grows to fill a desktop." },
  ];
</script>

<svelte:head>
  <title>GurukulOS: run your coaching institute from one phone</title>
  <meta
    name="description"
    content="Timetable, attendance, homework, tests, doubts and fees for independent teachers and coaching institutes."
  />
</svelte:head>

<div class="landing" data-designed>
  <section class="hero" aria-labelledby="hero-heading">
    <div class="hero-text">
      <h1 id="hero-heading">Run your whole coaching institute from one phone.</h1>
      <p class="lead">
        Timetable, attendance, homework, tests, doubts and fees, in one place. Made for the teacher at the front of
        the class, not to replace them.
      </p>
      <div class="actions">
        <a class="cta" href={resolve("/(auth)/signin")}>Sign in with your mobile number</a>
        <a class="cta-quiet" href={resolve("/home")}>Open my institute</a>
      </div>
    </div>

    <figure class="today" aria-label="Example: a teacher's day in GurukulOS">
      <figcaption>Today, Tuesday</figcaption>
      <ol>
        {#each today as row (row.time)}
          <li>
            <span class="when"><b>{row.time}</b> {row.period}</span>
            <span class="what">
              <b>{row.batch}</b>
              <span>{row.lesson}</span>
            </span>
            <span class="note">{row.note}</span>
          </li>
        {/each}
      </ol>
    </figure>
  </section>

  <section class="people" aria-labelledby="people-heading">
    <h2 id="people-heading">One app for everyone in the class</h2>
    <div class="columns">
      {#each people as p (p.who)}
        <div class="column">
          <h3>{p.who}</h3>
          <ul>
            {#each p.lines as line (line)}<li>{line}</li>{/each}
          </ul>
        </div>
      {/each}
    </div>
  </section>

  <section class="promises" aria-labelledby="promises-heading">
    <h2 id="promises-heading">What we promise every institute</h2>
    <dl>
      {#each promises as p (p.head)}
        <div class="promise">
          <dt>{p.head}</dt>
          <dd>{p.body}</dd>
        </div>
      {/each}
    </dl>
  </section>

  <footer class="foot">
    <p>GurukulOS is an operating system for independent educators and coaching institutes.</p>
    <a href={resolve("/(auth)/signin")}>Sign in</a>
  </footer>
</div>

<style lang="postcss">
  @reference 'src/app.css';

  div.landing {
    @apply flex flex-col;

    /* The board: it continues the app bar, so the page opens on the front of a classroom */
    section.hero {
      @apply grid gap-10 bg-board px-5 pt-10 pb-14 text-chalk sm:px-8 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:px-[max(2.5rem,calc((100vw-72rem)/2))] lg:pt-20 lg:pb-24;

      div.hero-text {
        @apply flex flex-col items-start gap-6;
      }
      h1 {
        @apply max-w-[14ch] text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.025em] sm:text-6xl lg:text-[4.25rem];
      }
      p.lead {
        @apply max-w-[46ch] text-lg leading-relaxed text-chalk-muted sm:text-xl;
      }
      div.actions {
        @apply flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center;
      }
      a.cta {
        @apply inline-flex min-h-12 items-center justify-center rounded-lg bg-secondary px-5 text-base font-semibold text-on-secondary transition-[filter] hover:brightness-105 active:brightness-95;
      }
      a.cta-quiet {
        @apply inline-flex min-h-12 items-center justify-center rounded-lg border border-chalk-muted/40 px-5 text-base font-semibold text-chalk hover:bg-board-raised;
      }
      a:focus-visible {
        outline-color: var(--color-secondary);
      }

      /* The day's timetable, written on the board */
      figure.today {
        @apply flex flex-col gap-3 rounded-2xl border border-board-raised bg-[color-mix(in_oklch,var(--color-board),black_12%)] p-4 sm:p-6;

        figcaption {
          @apply text-[0.9375rem] font-medium text-chalk-muted;
        }
        ol {
          @apply flex flex-col;
        }
        li {
          @apply grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-dashed border-chalk-muted/30 py-4 sm:grid-cols-[4.75rem_minmax(0,1fr)_auto] sm:items-center;
        }
        span.when {
          @apply text-sm text-chalk-muted;

          b {
            @apply block text-2xl leading-none font-semibold text-chalk;
            font-family: var(--font-display);
          }
        }
        span.what {
          @apply flex min-w-0 flex-col;

          b {
            @apply truncate font-semibold;
          }
          span {
            @apply text-[0.9375rem] text-chalk-muted;
          }
        }
        span.note {
          @apply col-start-2 justify-self-start rounded-md bg-board-raised px-2 py-0.5 text-[0.8125rem] font-medium text-chalk sm:col-start-auto;
        }
        li:first-child span.note {
          @apply bg-secondary text-on-secondary;
        }
      }
    }

    section.people,
    section.promises {
      @apply mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-14 sm:px-8 sm:py-20;

      h2 {
        @apply max-w-[24ch] text-3xl leading-tight font-semibold tracking-tight sm:text-4xl;
      }
    }

    section.people div.columns {
      @apply grid gap-8 sm:grid-cols-3 sm:gap-0;

      div.column {
        @apply flex flex-col gap-3 sm:border-l sm:border-border-muted sm:px-6 sm:first:border-l-0 sm:first:pl-0;
      }
      h3 {
        @apply text-xl font-semibold;
      }
      ul {
        @apply flex flex-col gap-2.5 text-text-muted;
      }
      li {
        @apply leading-relaxed;
      }
    }

    section.promises {
      @apply border-t border-border-muted;

      dl {
        @apply grid gap-x-12 gap-y-8 sm:grid-cols-2;
      }
      div.promise {
        @apply flex flex-col gap-1.5;
      }
      dt {
        @apply text-lg font-semibold;
        font-family: var(--font-display);
      }
      dd {
        @apply max-w-[52ch] leading-relaxed text-text-muted;
      }
    }

    footer.foot {
      @apply mt-auto flex flex-col gap-2 border-t border-border-muted bg-background px-5 py-8 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-[max(2.5rem,calc((100vw-72rem)/2))];

      a {
        @apply font-semibold text-primary underline underline-offset-4;
      }
    }
  }
</style>
