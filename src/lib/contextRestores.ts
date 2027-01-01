import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Counts how often the browser has taken the graphics card away from the page
 * and given it back, as phones do when memory runs low. three.js uploads the
 * model and the pictures again by itself, but what was drawn on the card once
 * is gone. Whoever draws such a picture has to do it again when this changes.
 */
export function useContextRestores() {
  const canvas = useThree((state) => state.gl.domElement);
  const [restores, setRestores] = useState(0);

  useEffect(() => {
    const countRestore = () => setRestores((count) => count + 1);
    canvas.addEventListener("webglcontextrestored", countRestore);
    return () =>
      canvas.removeEventListener("webglcontextrestored", countRestore);
  }, [canvas]);

  return restores;
}
