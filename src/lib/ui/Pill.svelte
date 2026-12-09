<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    tone = "plain",
    children,
  }: { tone?: "plain" | "ok" | "warn" | "bad"; children: Snippet } = $props();
</script>

<span class="pill {tone}">{@render children()}</span>

<style lang="postcss">
  @reference 'src/app.css';

  /* Soft washes for states a list shows many times; solid marigold for the one thing to notice */
  .pill {
    @apply inline-flex min-h-6 items-center rounded-md border border-border-muted bg-midground px-2 text-xs font-semibold whitespace-nowrap text-text;
  }
  .ok {
    @apply border-[color-mix(in_oklch,var(--color-success)_40%,white)] bg-success-tint text-success;
  }
  .warn {
    @apply border-secondary bg-secondary text-on-secondary;
  }
  .bad {
    @apply border-[color-mix(in_oklch,var(--color-danger)_40%,white)] bg-danger-tint text-danger;
  }
</style>
