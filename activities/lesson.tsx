import { useEffect, useRef, useState } from "react";
import { exercises, exerciseTitles, type QueryExercise, type Rows } from "./exercises";
import { runQuery, type Result } from "./runtime";

export const lessonIds = Object.keys(exercises);

function DataTable({ label, columns, rows }: { label: string; columns: string[]; rows: Rows }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-left text-xs">
        <caption className="py-1 text-left font-semibold text-body">{label}</caption>
        <thead><tr>{columns.map((column, i) => <th className="border-b border-line p-1.5" key={i}>{column}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>{row.map((value, j) => (
            <td key={j} className="border-b border-line p-1.5">{value === null ? <i>NULL</i> : String(value)}</td>
          ))}</tr>)}
          {!rows.length && <tr><td colSpan={columns.length} className="p-1.5 text-muted">无记录</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function QueryActivity({ exercise, lessonId }: { exercise: QueryExercise; lessonId: string }) {
  const draftKey = "osg:module-database-sql:sql-draft:" + lessonId;
  const passKey = "osg:module-database-sql:sql-pass:" + lessonId;
  const [query, setQuery] = useState(() => read(draftKey) ?? exercise.starter);
  const [pass, setPass] = useState(() => read(passKey));
  const [saveFailed, setSaveFailed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState("");
  const [checked, setChecked] = useState(false);
  const [running, setRunning] = useState(false);
  const active = useRef<AbortController>();
  useEffect(() => () => active.current?.abort(), []);
  const stamp = JSON.stringify([query, exercise.tables, exercise.datasets.map(({ rows, expected }) => [rows, expected])]);

  function edit(value: string) {
    setQuery(value);
    setResults([]);
    setStatus("");
    try { localStorage.setItem(draftKey, value); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }

  function matches(result: Result, i: number) {
    return result.columns.length === exercise.output.length &&
      JSON.stringify(result.values) === JSON.stringify(exercise.datasets[i].expected);
  }

  async function run(all: boolean) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setRunning(true);
    setChecked(all);
    setResults([]);
    setStatus("正在运行 SQLite…");
    try {
      const rows = await runQuery(exercise, query, all, controller.signal);
      if (controller.signal.aborted) return;
      setResults(rows);
      const correct = rows.filter(matches).length;
      setStatus(all ? `通过 ${correct} / ${rows.length} 组数据` : "查询完成");
      if (all && correct === rows.length) {
        setPass(stamp);
        try { localStorage.setItem(passKey, stamp); } catch { /* The result stays visible until navigation. */ }
      } else if (all && pass === stamp) {
        setPass(null);
        try { if (read(passKey) === stamp) localStorage.removeItem(passKey); } catch { /* Storage may be unavailable. */ }
      }
    } catch (error) {
      if (!controller.signal.aborted) setStatus(error instanceof Error ? error.message : "查询失败，请重试。");
    } finally {
      if (active.current === controller) {
        active.current = undefined;
        setRunning(false);
      }
    }
  }

  function stop() {
    active.current?.abort();
    active.current = undefined;
    setRunning(false);
    setStatus("已停止，可以修改查询后重新运行。");
  }

  function sourceTables(i: number) {
    return exercise.tables.map((table, j) => <DataTable key={table.name} label={table.name}
      columns={table.columns.map((column) => column.split(" ")[0])} rows={exercise.datasets[i].rows[j]} />);
  }

  return (
    <section id="sql-practice" aria-labelledby="sql-title" className="card space-y-4 p-4 sm:p-6 print:hidden">
      <h2 id="sql-title" className="text-lg font-semibold text-body">SQL 查询练习 · {exerciseTitles[lessonId]}</h2>
      <p className="text-sm text-body">{exercise.task}</p>
      <div className="space-y-1 text-xs text-muted">
        {exercise.tables.map((table) => <p key={table.name}><code>{table.name} ({table.columns.join(", ")})</code></p>)}
      </div>
      <details className="text-sm"><summary className="cursor-pointer font-medium">查看示例数据与预期结果</summary>
        <div className="mt-2 space-y-2">{sourceTables(0)}
          <DataTable label="预期结果" columns={exercise.output} rows={exercise.datasets[0].expected} />
        </div>
      </details>
      <label className="block text-sm font-semibold" htmlFor="sql-editor">SQL 查询</label>
      <textarea id="sql-editor" className="input w-full resize-y font-mono text-sm leading-relaxed" rows={6}
        spellCheck={false} autoCapitalize="off" autoCorrect="off" value={query} readOnly={running}
        onChange={(event) => edit(event.target.value)} />
      {saveFailed && <p className="text-xs text-muted">浏览器未能保存草稿，离开前请复制查询。</p>}
      {pass === stamp && <p className="text-sm font-semibold">此版本已通过两组数据</p>}
      <p className="text-xs text-muted">执行单条 SELECT 或 WITH 查询。按行顺序和列值检查，可自选列别名。首次运行约需下载 735 KiB，浏览器保留缓存后可离线练习。</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={running || !query.trim()} className="btn-ghost text-sm" onClick={() => run(false)}>运行示例</button>
        <button type="button" disabled={running || !query.trim()} className="btn-primary text-sm" onClick={() => run(true)}>检查两组数据</button>
        {running && <button type="button" className="btn-ghost text-sm" onClick={stop}>停止查询</button>}
      </div>
      <p role="status" className="text-sm font-semibold text-body">{status}</p>
      {results.map((result, i) => (
        <div key={i} className="space-y-2 rounded-lg bg-surface-2 p-3 text-sm">
          {checked && <p className="font-semibold">{i === 0 ? "示例数据" : "新数据"} · {matches(result, i) ? "通过" : "结果不符"}</p>}
          <DataTable label="实际结果" columns={result.columns} rows={result.values} />
          {checked && !matches(result, i) && <p className="text-muted">{exercise.datasets[i].hint}</p>}
          {checked && <details>
            <summary className="cursor-pointer">对照输入与预期</summary>
            {sourceTables(i)}
            <DataTable label="预期结果" columns={exercise.output} rows={exercise.datasets[i].expected} />
          </details>}
        </div>
      ))}
    </section>
  );
}

export default function LessonActivity({ lessonId }: { lessonId: string }) {
  const exercise = exercises[lessonId];
  return exercise ? <QueryActivity key={lessonId} exercise={exercise} lessonId={lessonId} /> : null;
}
