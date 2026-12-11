<script lang="ts">
  // Shown while an agent phase runs.
</script>

<p class="thinking" role="status">
  <span class="dots" aria-hidden="true"><span></span><span></span><span></span></span>
  Thinking…
</p>

<style>
  .thinking {
    display: flex;
    align-items: center;
    gap: var(--s2);
    margin: 0;
    color: var(--muted);
    font-size: var(--fs-sm);
  }

  .dots {
    display: inline-flex;
    gap: var(--s1);
  }

  .dots span {
    width: var(--s2);
    height: var(--s2);
    border-radius: 50%;
    background: var(--muted);
    animation: pulse 1.2s ease-in-out infinite;
  }

  .dots span:nth-child(2) {
    animation-delay: 0.2s;
  }

  .dots span:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.3;
    }
    50% {
      opacity: 1;
    }
  }
</style>
