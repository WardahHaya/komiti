import { useEffect, useState } from "react";
import { readCircle } from "./chain.js";
import { loadList } from "./data.js";

// Loads the circle list from the chain and keeps it fresh. `me` adds mine/needsPay flags.
export function useCircles(me, version) {
  const [state, setState] = useState({ loading: true, circles: [], count: 0 });
  useEffect(() => {
    let live = true;
    const load = () =>
      loadList(readCircle, 30, me)
        .then((r) => live && setState({ loading: false, error: null, ...r }))
        .catch((e) => live && setState((s) => ({ ...s, loading: false, error: e.shortMessage || e.message })));
    load();
    const t = setInterval(load, 12000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [me, version]);
  return state;
}
