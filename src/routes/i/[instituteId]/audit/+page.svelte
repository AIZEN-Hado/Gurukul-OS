<script lang="ts">
  import { usePaginatedQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const log = usePaginatedQuery(
    api.audit.queries.list,
    () => (inst.data ? { instituteId: inst.id } : "skip"),
    { initialNumItems: 50 },
  );
</script>

<svelte:head><title>Audit log | GurukulOS</title></svelte:head>

<section class="audit">
  <h1>Audit log</h1>
  {#if log.error}
    <p role="alert">{errorMessage(log.error)}</p>
  {:else}
    <table>
      <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
      <tbody>
        {#each log.results as r (r._id)}
          <tr>
            <td>{dateTime(r._creationTime, inst.data!.timezone)}</td>
            <td>{r.actorName}</td>
            <td>{r.action}</td>
            <td>{r.metadata ? JSON.stringify(r.metadata) : ""}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if log.status === "CanLoadMore"}<button onclick={() => log.loadMore(50)}>Load more</button>{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.audit {
    @apply flex flex-col gap-3;

    /* The details column carries long text; let it wrap */
    :global(td:last-child) {
      @apply min-w-64 whitespace-normal;
    }
  }
</style>
