<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";

  const auth = useRequireSignIn();
  const client = useConvexClient();
  const mine = useQuery(api.consents.queries.mine, () => (auth.isAuthenticated ? {} : "skip"));
  let error = $state("");

  const decide = async (
    instituteId: Id<"institutes">,
    subjectUserId: string,
    purpose: "service" | "communications" | "ai_improvement",
    granted: boolean,
  ) => {
    error = "";
    try {
      await client.mutation(api.consents.mutations.decide, { instituteId, subjectUserId, purpose, granted });
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>My consents | GurukulOS</title></svelte:head>

<section class="my-consents">
  <h1>Privacy choices</h1>
  <p>Withdraw any choice here as easily as you gave it. Withdrawing the service choice closes the batches at once.</p>
  {#if error}<p role="alert">{error}</p>{/if}
  {#each mine.data ?? [] as group (group.instituteId + group.subjectUserId)}
    <article>
      <h2>{group.subjectName} at {group.instituteName}</h2>
      <ul>
        {#each group.decisions as d (d.purpose)}
          <li>
            {d.title}{d.required ? " (needed to use the institute)" : ""}: {d.inForce ? "yes" : "no"}
            <button onclick={() => decide(group.instituteId, group.subjectUserId, d.purpose, !d.inForce)}>
              {d.inForce ? "Withdraw" : "Give"}
            </button>
          </li>
        {/each}
      </ul>
    </article>
  {:else}
    <p>Nothing to show.</p>
  {/each}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.my-consents {
    @apply mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pt-7 pb-16 sm:px-6 sm:pt-10;
  }
</style>
