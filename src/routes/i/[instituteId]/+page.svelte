<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const client = useConvexClient();
  const isStudent = $derived(hasRole(inst.data, "student"));

  const from = Date.now() - 60 * 60 * 1000;
  const today = useQuery(api.schedule.queries.sessions, () =>
    inst.data ? { instituteId: inst.id, from, to: from + 2 * 24 * 60 * 60 * 1000 } : "skip",
  );
  const batches = useQuery(api.batches.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const attendance = useQuery(api.attendance.queries.summary, () =>
    inst.data && isStudent ? { instituteId: inst.id } : "skip",
  );

  const waiting = $derived((batches.data ?? []).filter((b) => b.waitingForConsent));
  let parentLink = $state("");
  let error = $state("");

  const askParent = async () => {
    error = "";
    try {
      const token = await client.mutation(api.guardians.mutations.createRequest, { instituteId: inst.id });
      parentLink = `${location.origin}${resolve("/guardian/[token]", { token })}`;
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>{inst.data?.name ?? "Institute"} | GurukulOS</title></svelte:head>

<section class="overview">
  <p>You are: {inst.data?.myRoles.join(", ")}</p>

  {#if waiting.length}
    <h2>Waiting for your parent's consent</h2>
    <p>
      You joined {waiting.map((b) => b.name).join(", ")}. A parent or guardian has to agree before you can
      see classes, notes and tests.
    </p>
    {#if parentLink}
      <p>Send this link to your parent. It works for 7 days.</p>
      <input readonly value={parentLink} />
      <a href={`https://wa.me/?text=${encodeURIComponent(parentLink)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
    {:else}
      <button onclick={askParent}>Make a link for my parent</button>
    {/if}
    {#if error}<p role="alert">{error}</p>{/if}
  {/if}

  {#if isStudent && attendance.data}
    <p>
      Your attendance: {attendance.data.percent === null ? "no classes yet" : `${attendance.data.percent}%`}
      ({attendance.data.present} present, {attendance.data.late} late, {attendance.data.absent} absent)
    </p>
  {/if}

  <h2>Next classes</h2>
  {#if today.isLoading}
    <p>Loading…</p>
  {:else if today.error}
    <p role="alert">{errorMessage(today.error)}</p>
  {:else if !today.data?.length}
    <p>No classes in the next two days.</p>
  {:else}
    <ul>
      {#each today.data as s (s._id)}
        <li>
          <a href={resolve("/i/[instituteId]/sessions/[sessionId]", { instituteId: inst.id, sessionId: s._id })}>
            {dateTime(s.startsAt, inst.data!.timezone)} · {s.batchName} · {s.subject}
          </a>
          {#if s.cancelled}(cancelled){/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.overview {
    @apply flex flex-col gap-3;
  }
</style>
