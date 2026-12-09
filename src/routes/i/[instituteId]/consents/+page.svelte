<script lang="ts">
  import { useQuery } from "convex-svelte";
  import Pill from "#lib/ui/Pill.svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const rows = useQuery(api.consents.queries.forInstitute, () => (inst.data ? { instituteId: inst.id } : "skip"));
</script>

<svelte:head><title>Consents | GurukulOS</title></svelte:head>

<section class="consents">
  <h1>Consent records</h1>
  {#if rows.error}
    <p role="alert">{errorMessage(rows.error)}</p>
  {:else}
    <table>
      <thead><tr><th>When</th><th>About</th><th>Decided by</th><th>Purpose</th><th>Decision</th><th>How</th><th>Notice</th></tr></thead>
      <tbody>
        {#each rows.data ?? [] as r (r._id)}
          <tr>
            <td>{dateTime(r.at, inst.data!.timezone)}</td>
            <td>{r.subject}</td>
            <td>{r.decidedBy}</td>
            <td>{r.purpose}</td>
            <td>
              <Pill tone={r.granted && !r.withdrawnAt ? "ok" : "bad"}>
                {r.granted ? (r.withdrawnAt ? `Withdrawn ${dateTime(r.withdrawnAt, inst.data!.timezone)}` : "Granted") : "Declined"}
              </Pill>
            </td>
            <td>{r.method}</td>
            <td>{r.noticeVersion}</td>
          </tr>
        {:else}
          <tr><td colspan="7">No consents recorded yet.</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.consents {
    @apply flex flex-col gap-3;
  }
</style>
