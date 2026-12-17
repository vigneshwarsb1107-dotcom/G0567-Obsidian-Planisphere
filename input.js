export function createInputController({ onPauseToggle, onRestart, onMenu, onInteractCW, onInteractCCW }) {
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  function clearKeys() {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
  }

  function setKey(code, pressed) {
    if (code === "ArrowUp" || code === "KeyW") keys.up = pressed;
    else if (code === "ArrowDown" || code === "KeyS") keys.down = pressed;
    else if (code === "ArrowLeft" || code === "KeyA") keys.left = pressed;
    else if (code === "ArrowRight" || code === "KeyD") keys.right = pressed;
  }

  function onKeyDown(e) {
    if (e.code === "Space") {
      e.preventDefault();
      if (onPauseToggle) onPauseToggle();
      return;
    }
    if (e.code === "KeyR") {
      e.preventDefault();
      if (onRestart) onRestart();
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      if (onMenu) onMenu();
      return;
    }
    if (e.code === "KeyE" && !e.repeat) {
      if (onInteractCW) onInteractCW();
      return;
    }
    if (e.code === "KeyQ" && !e.repeat) {
      if (onInteractCCW) onInteractCCW();
      return;
    }
    setKey(e.code, true);
  }

  function onKeyUp(e) {
    setKey(e.code, false);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearKeys);

  return {
    getState: () => ({ ...keys }),
    clearKeys,
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    },
  };
}
