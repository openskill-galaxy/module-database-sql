// Runs only our program; learner text is passed to a private in-memory SQLite database.
self.onmessage = async ({ data: { wasm, tables, datasets, query } }) => {
  try {
    const engine = await initSqlJs({ wasmBinary: wasm });
    self.postMessage({ ready: true });
    const results = datasets.map(({ rows }) => {
      const db = new engine.Database();
      try {
        tables.forEach((table, i) => {
          db.run("CREATE TABLE " + table.name + " (" + table.columns.join(", ") + ")");
          const insert = db.prepare("INSERT INTO " + table.name + " VALUES (" + table.columns.map(() => "?").join(",") + ")");
          try { rows[i].forEach((row) => insert.run(row)); }
          finally { insert.free(); }
        });
        db.run("PRAGMA query_only = ON");
        let result;
        for (const statement of db.iterateStatements(query)) {
          if (result) throw new Error("每次运行一条查询。");
          const sql = statement.getSQL().replace(/^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/, "");
          if (!/^(?:SELECT|WITH)\b/i.test(sql)) throw new Error("请输入 SELECT 查询，可用 WITH 定义公共表表达式。");
          const columns = statement.getColumnNames();
          if (!columns.length) throw new Error("查询需要返回结果列。");
          const values = [];
          while (statement.step()) {
            if (values.length >= 100) throw new Error("结果超过 100 行，请收窄查询。");
            const row = statement.get();
            if (row.some((v) => v instanceof Uint8Array || String(v).length > 2048)) {
              throw new Error("练习结果应为数字、空值或不超过 2048 字的文本。");
            }
            values.push(row);
          }
          result = { columns, values };
        }
        if (!result) throw new Error("请输入一条 SELECT 查询。");
        return result;
      } finally { db.close(); }
    });
    self.postMessage({ results });
  } catch (error) {
    self.postMessage({ error: String(error.message || error).slice(0, 1200) });
  }
};
