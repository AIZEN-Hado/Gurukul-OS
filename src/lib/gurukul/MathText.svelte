<script lang="ts">
  import katex from "katex";
  import "katex/dist/katex.min.css";

  // Text with LaTeX between $...$ or $$...$$. Plain parts stay text; only KaTeX output is HTML.
  let { text }: { text: string } = $props();
  const parts = $derived(text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/));
  const render = (tex: string, displayMode: boolean) =>
    katex.renderToString(tex, { displayMode, throwOnError: false, trust: false, maxExpand: 500, maxSize: 20 });
</script>

<span class="math-text">
  <!-- prettier-ignore -->
  {#each parts as part, i (i)}{#if i % 2}{@html part.startsWith("$$") ? render(part.slice(2, -2), true) : render(part.slice(1, -1), false)}{:else}{part}{/if}{/each}
</span>

<style lang="postcss">
  @reference 'src/app.css';

  span.math-text {
    @apply max-w-full overflow-x-auto whitespace-pre-wrap;
  }
</style>
