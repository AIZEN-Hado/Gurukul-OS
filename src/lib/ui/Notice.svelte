<script lang="ts">
  import type { Snippet } from "svelte";

  // A message box: info (neutral), warn (gold), bad (red). `role` is passed by the caller:
  // "status" for things that are merely true, "alert" for things the user must act on.
  let {
    tone = "info",
    role,
    children,
  }: {
    tone?: "info" | "warn" | "bad";
    role?: "status" | "alert";
    children: Snippet;
  } = $props();
</script>

<div class="notice {tone}" {role}>{@render children()}</div>

<style lang="postcss">
  @reference 'src/app.css';

  .notice {
    @apply flex flex-col items-start gap-2 rounded-lg border border-[color-mix(in_oklch,var(--color-primary)_30%,white)] bg-primary-tint px-3.5 py-3 text-[0.9375rem] leading-normal;
  }
  .warn {
    @apply border-[color-mix(in_oklch,var(--color-secondary)_60%,white)] bg-secondary-tint;
  }
  .bad {
    @apply border-[color-mix(in_oklch,var(--color-danger)_40%,white)] bg-danger-tint;
  }
</style>
