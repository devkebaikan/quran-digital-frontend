import { useEffect, useState } from "react";

/**
 * Hook sederhana untuk merespons media query (mis. (max-width: 639px)).
 */
export default function useMediaQuery(query) {
  const [cocok, setCocok] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const perbarui = () => setCocok(mq.matches);
    perbarui();
    mq.addEventListener("change", perbarui);
    return () => mq.removeEventListener("change", perbarui);
  }, [query]);

  return cocok;
}
