import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

export type ApiResult<T> =
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: T; error: null }
  | { status: "error"; data: null; error: string };

const loading = { status: "loading", data: null, error: null } as const;

/**
 * Fetches a JSON endpoint on mount and whenever `path` changes. Pass null to skip.
 * A path change reports "loading" again; `reload()` refreshes in the background.
 */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ path: string | null; result: ApiResult<T> }>({
    path,
    result: loading,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    if (!path) return;
    apiRequest<T>(path)
      .then((data) => {
        if (active) setState({ path, result: { status: "success", data, error: null } });
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            path,
            result: {
              status: "error",
              data: null,
              error: error instanceof Error ? error.message : "Unable to load content.",
            },
          });
        }
      });
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback(
    (data: T) => setState({ path, result: { status: "success", data, error: null } }),
    [path],
  );
  const result: ApiResult<T> = state.path === path ? state.result : loading;
  return { ...result, reload, setData };
}
