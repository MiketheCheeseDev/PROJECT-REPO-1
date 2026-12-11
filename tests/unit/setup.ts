// jsdom has no Web Animations API; Svelte transitions need element.animate().
if (typeof Element !== 'undefined' && typeof Element.prototype.animate !== 'function') {
  Element.prototype.animate = function (_keyframes: unknown, options?: number | KeyframeAnimationOptions) {
    const duration = typeof options === 'number' ? options : Number(options?.duration ?? 0);
    const animation = {
      playState: 'running' as AnimationPlayState,
      currentTime: 0 as number | null,
      effect: null as unknown,
      onfinish: null as null | (() => void),
      finished: Promise.resolve(),
      cancel() {
        this.playState = 'idle';
      },
      finish() {
        this.playState = 'finished';
        this.onfinish?.();
      },
    };
    setTimeout(() => animation.playState === 'running' && animation.finish(), duration);
    return animation as unknown as Animation;
  };
}
