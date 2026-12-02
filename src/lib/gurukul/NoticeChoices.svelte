<script lang="ts">
  // The per-purpose notices with a yes/no for each (F-06). `service` is required to join.
  type Purpose = "service" | "communications" | "ai_improvement";
  type Notice = { purpose: Purpose; title: string; body: string; required: boolean; version: string };

  let { notices, decisions = $bindable() }: { notices: Notice[]; decisions: Record<Purpose, boolean> } = $props();
</script>

<fieldset class="notices">
  <legend>Privacy choices</legend>
  {#each notices as n (n.purpose)}
    <div>
      <label>
        <input type="checkbox" bind:checked={decisions[n.purpose]} />
        <strong>{n.title}</strong>{n.required ? " (required)" : " (optional)"}
      </label>
      <p><small>{n.body}</small></p>
    </div>
  {/each}
</fieldset>

<style lang="postcss">
  @reference 'src/app.css';

  fieldset.notices {
    @apply flex flex-col gap-2;
  }
</style>
