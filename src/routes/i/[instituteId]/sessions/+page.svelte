<script lang="ts">
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const DAY = 24 * 60 * 60 * 1000;
  let weekOffset = $state(0);
  const start = new Date().setHours(0, 0, 0, 0);
  const from = $derived(start + weekOffset * 7 * DAY);
  const sessions = useQuery(api.schedule.queries.sessions, () =>
    inst.data ? { instituteId: inst.id, from, to: from + 7 * DAY } : "skip",
  );
</script>

<svelte:head><title>Timetable | GurukulOS</title></svelte:head>

<section class="timetable">
  <h1>Timetable</h1>
  <p>
    <button onclick={() => weekOffset--}>Previous week</button>
    <button onclick={() => (weekOffset = 0)}>This week</button>
    <button onclick={() => weekOffset++}>Next week</button>
  </p>
  {#if sessions.isLoading}
    <p>Loading…</p>
  {:else if sessions.error}
    <p role="alert">{errorMessage(sessions.error)}</p>
  {:else}
    <ul>
      {#each sessions.data ?? [] as s (s._id)}
        <li>
          <a href={resolve("/i/[instituteId]/sessions/[sessionId]", { instituteId: inst.id, sessionId: s._id })}>
            {dateTime(s.startsAt, inst.data!.timezone)}
          </a>
          · {s.batchName} · {s.subject} · {s.durationMin} min
          · {s.mode === "online" ? "online" : s.location}
          {#if s.educatorName}· {s.educatorName}{/if}
          {#if s.cancelled}(cancelled){/if}
        </li>
      {:else}
        <li>No classes this week.</li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.timetable {
    @apply flex flex-col gap-3;
  }
</style>
