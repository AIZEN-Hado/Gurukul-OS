<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { hasRole, setInstitute } from "#lib/gurukul/institute.svelte.js";

  let { children } = $props();

  const auth = useRequireSignIn();
  const instituteId = $derived(page.params.instituteId as Id<"institutes">);
  const institute = useQuery(api.institutes.queries.get, () =>
    auth.isAuthenticated ? { instituteId } : "skip",
  );
  setInstitute({
    get id() {
      return instituteId;
    },
    get data() {
      return institute.data;
    },
  });

  const i = $derived(institute.data);
  const p = $derived({ instituteId });
</script>

<div class="institute">
  {#if institute.error}
    <p role="alert">{errorMessage(institute.error)}</p>
    <a href={resolve("/home")}>Back home</a>
  {:else if !i}
    <p>Loading…</p>
  {:else}
    <nav aria-label="Institute">
      <strong>{i.name}</strong>
      <a href={resolve("/i/[instituteId]", p)}>Overview</a>
      <a href={resolve("/i/[instituteId]/batches", p)}>Batches</a>
      <a href={resolve("/i/[instituteId]/sessions", p)}>Timetable</a>
      <a href={resolve("/i/[instituteId]/announcements", p)}>Announcements</a>
      <a href={resolve("/i/[instituteId]/tests", p)}>Tests</a>
      <a href={resolve("/i/[instituteId]/homework", p)}>Homework</a>
      {#if hasRole(i, "student")}
        <a href={resolve("/i/[instituteId]/doubts", p)}>My doubts</a>
      {/if}
      {#if hasRole(i, "student", "parent")}
        <a href={resolve("/i/[instituteId]/progress", p)}>Progress</a>
      {/if}
      {#if hasRole(i, "owner", "admin", "educator")}
        <a href={resolve("/i/[instituteId]/questions", p)}>Question bank</a>
        <a href={resolve("/i/[instituteId]/topics", p)}>Syllabus</a>
      {/if}
      <a href={resolve("/i/[instituteId]/fees", p)}>Fees</a>
      {#if hasRole(i, "owner", "admin")}
        <a href={resolve("/i/[instituteId]/members", p)}>Members</a>
        <a href={resolve("/i/[instituteId]/consents", p)}>Consents</a>
      {/if}
      {#if hasRole(i, "owner")}
        <a href={resolve("/i/[instituteId]/settings", p)}>Settings</a>
        <a href={resolve("/i/[instituteId]/data-requests", p)}>Data requests</a>
        <a href={resolve("/i/[instituteId]/audit", p)}>Audit log</a>
        <a href={resolve("/i/[instituteId]/metrics", p)}>Metrics</a>
      {/if}
      <a href={resolve("/home")}>All institutes</a>
    </nav>
    {@render children()}
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  div.institute {
    @apply flex flex-col gap-4 p-4;

    nav {
      @apply flex flex-wrap items-center gap-3;
    }

    /* keep wide form controls and tables inside a 360px screen */
    :global {
      input,
      select,
      textarea,
      fieldset {
        @apply max-w-full min-w-0;
      }

      table {
        @apply block max-w-full overflow-x-auto;
      }
    }
  }
</style>
