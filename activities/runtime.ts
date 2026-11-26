import workerCode from "./worker.js?raw";
import type { QueryExercise, Rows } from "./exercises";

const version = "1.17.0";
export interface Result { columns: string[]; values: Rows }

export async function runQuery(exercise: QueryExercise, query: string, all: boolean, signal: AbortSignal): Promise<Result[]> {
  let cache: Cache | undefined;
  try { cache = await caches.open("openskill-sql-lab-" + version); } catch { /* Caching is optional. */ }
  async function asset(file: string) {
    const url = new URL(import.meta.env.BASE_URL + "sqlite-runtime/" + version + "/" + file, location.href);
    const saved = await cache?.match(url).catch(() => undefined);
    if (saved) return saved;
    let response: Response;
    try {
      response = await fetch(url, { signal });
      if (!response.ok) throw new Error(String(response.status));
    } catch {
      if (signal.aborted) throw new DOMException("已停止", "AbortError");
      throw new Error("首次运行需要联网下载 SQLite，恢复网络后请重试。");
    }
    if (cache) await cache.put(url, response.clone()).catch(() => {});
    return response;
  }
  const [js, wasm] = await Promise.all([
    asset("sql-wasm.js").then((response) => response.blob()),
    asset("sql-wasm.wasm").then((response) => response.arrayBuffer()),
  ]);
  if (signal.aborted) throw new DOMException("已停止", "AbortError");
  const url = URL.createObjectURL(new Blob([js, "\n", workerCode], { type: "text/javascript" }));
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let abort: (() => void) | undefined;
  try {
    return await new Promise<Result[]>((resolve, reject) => {
      abort = () => reject(new DOMException("已停止", "AbortError"));
      signal.addEventListener("abort", abort, { once: true });
      worker = new Worker(url);
      timer = setTimeout(() => reject(new Error("SQLite 启动超时，请重试。")), 15000);
      worker.onmessage = ({ data }) => {
        if (data.ready) {
          clearTimeout(timer);
          timer = setTimeout(() => reject(new Error("查询超过 5 秒，已停止。请检查连接条件或迭代范围。")), 5000);
        } else if (data.error) reject(new Error(data.error));
        else resolve(data.results);
      };
      worker.onerror = (event) => reject(new Error(event.message || "SQLite 运行失败，请重试。"));
      worker.postMessage({ wasm, tables: exercise.tables, datasets: all ? exercise.datasets : exercise.datasets.slice(0, 1), query }, [wasm]);
    });
  } finally {
    clearTimeout(timer!);
    if (abort) signal.removeEventListener("abort", abort);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}
