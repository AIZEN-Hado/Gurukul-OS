<script lang="ts">
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  const inst = useInstitute();
  const m = useQuery(api.metrics.queries.overview, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const show = (v: number | null, unit = "%") => (v === null ? "–" : `${v}${unit}`);
</script>

<svelte:head><title>Metrics | GurukulOS</title></svelte:head>

<section class="metrics">
  <h1>Teaching metrics</h1>
  <p><small>Measure first, then tune the rules (roadmap Phase 4).</small></p>
  {#if m.error}
    <p role="alert">{errorMessage(m.error)}</p>
  {:else if m.data}
    <dl>
      <dt>Doubts</dt><dd>{m.data.doubts}</dd>
      <dt>Median time to first reply</dt><dd>{show(m.data.medianHoursToFirstReply, " h")}</dd>
      <dt>Still confused after a reply</dt><dd>{show(m.data.stillConfusedPercent)}</dd>
      <dt>Replies that reused the answer bank</dt><dd>{show(m.data.answerBankReusePercent)}</dd>
      <dt>Homework answers</dt><dd>{m.data.homeworkAnswers}</dd>
      <dt>Answers where a hint was used</dt><dd>{show(m.data.homeworkWithHintsPercent)}</dd>
    </dl>
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.metrics {
    @apply flex flex-col gap-3;

    dl {
      @apply grid grid-cols-[auto_1fr] gap-x-4 gap-y-1;
    }
  }
</style>
