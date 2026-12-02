<script lang="ts">
  import { resolve } from "$app/paths";
  import Button from "#lib/ui/Button.svelte";
  import Card from "#lib/ui/Card.svelte";
</script>

<svelte:head>
  <title>GurukulOS</title>
</svelte:head>

<!-- Placeholder until T-016 builds the real home page (and moves this text into src/lib/i18n). -->
<div class="page">
  <Card>
    <h1 class="heading">GurukulOS</h1>
    <p class="lead">
      The operating system for independent educators. Run your whole institute from one phone.
    </p>
    <div class="actions">
      <Button variant="primary" href={resolve("/home")}>Open GurukulOS</Button>
      <Button href={resolve("/account")}>Your account</Button>
    </div>
  </Card>
</div>

<style lang="postcss">
  @reference 'src/app.css';

  div.page {
    @apply mx-auto flex w-full max-w-xl flex-col gap-3 p-4;

    h1.heading {
      @apply text-2xl font-extrabold;
    }
    p.lead {
      @apply mt-2 text-text-muted;
    }
    div.actions {
      @apply mt-4 flex gap-2;
    }
  }
</style>
