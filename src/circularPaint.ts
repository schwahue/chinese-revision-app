import { reducedMotion } from "./motion.ts";

function setViewportCircle(trigger: HTMLElement, target: HTMLElement, origin?: DOMRect) {
  const button = trigger.getBoundingClientRect();
  const x = button.left + button.width / 2;
  const y = button.top + button.height / 2;
  const width = Math.max(x, innerWidth - x);
  const height = Math.max(y, innerHeight - y);
  const radius = Math.ceil(Math.hypot(width, height));
  target.style.setProperty("--reveal-origin", `${x - (origin?.left ?? 0)}px ${y - (origin?.top ?? 0)}px`);
  target.style.setProperty("--reveal-radius", `${radius}px`);
}

export function paintElement(target: HTMLElement, onFinish: () => void, viewportTrigger?: HTMLElement) {
  if (viewportTrigger) setViewportCircle(viewportTrigger, target, target.getBoundingClientRect());
  target.setAttribute("data-circular-paint", "");
  const animation = target.getAnimations().find(
    animation => animation instanceof CSSAnimation && animation.animationName === "circular-paint",
  );

  function finish() {
    target.removeAttribute("data-circular-paint");
    target.style.removeProperty("--reveal-origin");
    target.style.removeProperty("--reveal-radius");
    onFinish();
  }
  if (!animation) {
    finish();
    return;
  }
  animation.onfinish = finish;
  return () => {
    animation.onfinish = null;
    finish();
  };
}

export function paintDocument(trigger: HTMLElement, update: () => void) {
  if (!document.startViewTransition || reducedMotion.matches) {
    update();
    return;
  }
  setViewportCircle(trigger, document.documentElement);
  document.startViewTransition(update);
}
