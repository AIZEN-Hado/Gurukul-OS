<script lang="ts">
  // The GurukulOS mark: a slate with a register tick and a dot of marigold chalk (ADR-0015)
  let { size = 28 }: { size?: number } = $props();
</script>

<svg class="brand-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
  <rect width="64" height="64" rx="14" fill="var(--color-board-raised)" />
  <rect x="12" y="49" width="40" height="3" rx="1.5" fill="var(--color-chalk-muted)" opacity="0.45" />
  <path
    d="M19 30.5l8.5 8.5L45 21.5"
    fill="none"
    stroke="var(--color-chalk)"
    stroke-width="6"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <circle cx="47" cy="42" r="3.5" fill="var(--color-secondary)" />
</svg>

<style lang="postcss">
  @reference 'src/app.css';

  svg.brand-mark {
    @apply shrink-0;
  }
</style>
