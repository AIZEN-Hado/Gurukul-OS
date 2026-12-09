<script lang="ts">
  let { children } = $props();
</script>

<div class="auth" data-designed>
  <aside class="board-side">
    <p class="statement">One sign-in for teachers, students and parents.</p>
    <p class="detail">
      Use the mobile number your institute has for you. We send a one-time code to it, so there is no password to
      remember.
    </p>
  </aside>
  <div class="sheet-side">
    <div class="sheet">
      {@render children()}
    </div>
  </div>
</div>

<style lang="postcss">
  @reference 'src/app.css';

  div.auth {
    @apply flex min-h-full flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)];

    /* The board carries on from the app bar on desktop; a phone goes straight to the form */
    aside.board-side {
      @apply hidden flex-col justify-end gap-5 bg-board px-12 pt-16 pb-20 text-chalk lg:flex;

      p.statement {
        @apply max-w-[16ch] text-5xl leading-[1.05] font-semibold tracking-[-0.02em];
        font-family: var(--font-display);
      }
      p.detail {
        @apply max-w-[40ch] text-lg leading-relaxed text-chalk-muted;
      }
    }

    div.sheet-side {
      @apply flex flex-1 items-start justify-center px-3 py-6 sm:items-center sm:px-6 sm:py-12;
    }
    div.sheet {
      @apply w-full max-w-md rounded-2xl border border-border-muted bg-foreground p-3 sm:p-6;
    }
  }
</style>
