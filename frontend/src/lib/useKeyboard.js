import { useEffect, useRef } from "react";

/**
 * Shared keyboard state hook.
 * Returns a ref whose .current is an object { codeString: boolean } updated live.
 * Also returns pressedOnce method to consume a key edge.
 */
export function useKeyboard() {
  const keys = useRef({});
  const edges = useRef({});

  useEffect(() => {
    const down = (e) => {
      if (!keys.current[e.code]) {
        edges.current[e.code] = true;
      }
      keys.current[e.code] = true;
      // Prevent page scroll on arrows/space
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e) => { keys.current[e.code] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const consume = (code) => {
    if (edges.current[code]) {
      edges.current[code] = false;
      return true;
    }
    return false;
  };

  return { keys, consume };
}
