<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { money, toMinor } from "#lib/gurukul/format.js";
  import type { Batch } from "./types.js";

  let { batch, currency }: { batch: Batch; currency: string } = $props();
  const client = useConvexClient();
  const plans = useQuery(api.fees.queries.plans, () => ({ batchId: batch._id }));

  let name = $state("");
  let rows = $state([{ dueDate: "", amount: "" }]);
  let message = $state("");

  const run = async (fn: () => Promise<unknown>) => {
    message = "";
    try {
      await fn();
    } catch (err) {
      message = errorMessage(err);
    }
  };
  const create = (e: SubmitEvent) => {
    e.preventDefault();
    void run(async () => {
      await client.mutation(api.fees.mutations.createPlan, {
        batchId: batch._id,
        name,
        instalments: rows.map((r) => ({ dueDate: r.dueDate, amountMinor: toMinor(r.amount, currency) })),
      });
      name = "";
      rows = [{ dueDate: "", amount: "" }];
    });
  };
  const invoiceNew = (feePlanId: Id<"feePlans">) =>
    run(async () => {
      const n = await client.mutation(api.fees.mutations.invoiceNewStudents, { instituteId: batch.instituteId, feePlanId });
      message = `Invoiced ${n} new student${n === 1 ? "" : "s"}`;
    });
</script>

<section class="batch-fees">
  <h2>Fee plans</h2>
  <ul>
    {#each plans.data ?? [] as p (p._id)}
      <li>
        {p.name}: {p.instalments.map((i) => `${money(i.amountMinor, p.currency)} by ${i.dueDate}`).join(", ")}
        <button onclick={() => invoiceNew(p._id)}>Invoice students who joined since</button>
      </li>
    {:else}
      <li>No fee plan yet.</li>
    {/each}
  </ul>

  <form onsubmit={create}>
    <label>Plan name <input bind:value={name} required maxlength="100" placeholder="2028 batch fee" /></label>
    {#each rows as row, i (i)}
      <fieldset>
        <legend>Instalment {i + 1}</legend>
        <label>Due <input type="date" bind:value={row.dueDate} required /></label>
        <label>Amount ({currency}) <input inputmode="decimal" bind:value={row.amount} required /></label>
      </fieldset>
    {/each}
    <button type="button" onclick={() => rows.push({ dueDate: "", amount: "" })}>Add instalment</button>
    <button type="submit">Create plan and invoice students</button>
  </form>
  {#if message}<p role="status">{message}</p>{/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch-fees {
    @apply flex flex-col gap-2;

    form {
      @apply flex max-w-md flex-col gap-2;
    }
  }
</style>
