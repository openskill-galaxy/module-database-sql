import catalog from "./catalog.json";

export const exerciseTitles: Readonly<Record<string, string>> = catalog;

export type Cell = string | number | null;
export type Rows = Cell[][];

export interface QueryExercise {
  task: string;
  tables: { name: string; columns: string[] }[];
  output: string[];
  datasets: { rows: Rows[]; expected: Rows; hint: string }[];
  starter: string;
}

export const exercises: Record<string, QueryExercise> = {
  "mod-database-sql-l-1": {
    task: "signups 的每行是一次报名提交。同一个人可以为同一场活动重复提交，也可以报名不同活动。按活动统计不同报名人数，输出活动编号和人数，按活动编号升序。",
    tables: [{ name: "signups", columns: ["submission INTEGER PRIMARY KEY", "event TEXT", "person INTEGER"] }],
    output: ["活动编号", "人数"],
    starter: "SELECT event, COUNT(*) AS people\nFROM signups\nGROUP BY event\nORDER BY event;",
    datasets: [
      { rows: [[[1, "B", 2], [2, "A", 2], [3, "A", 2], [4, "B", 3], [5, "B", 3]]],
        expected: [["A", 1], ["B", 2]], hint: "提交编号标识每次报名；先按活动分组，再按组内的人员编号去重。" },
      { rows: [[[9, "C", 8], [10, "B", 8], [11, "C", 8], [12, "C", 9], [13, "A", 8]]],
        expected: [["A", 1], ["B", 1], ["C", 2]], hint: "同一个人报名三场活动，三个组都要计入；同场活动的重复提交只计一次。" },
    ],
  },
  "mod-database-sql-l-3": {
    task: "branches 列出全部分馆，loans 每行是一笔借书记录。returned_on 为 NULL 表示尚未归还。输出每个分馆的编号和在借册数，保留结果为零的分馆，按分馆编号升序。",
    tables: [
      { name: "branches", columns: ["code TEXT PRIMARY KEY"] },
      { name: "loans", columns: ["id INTEGER PRIMARY KEY", "branch TEXT", "returned_on TEXT"] },
    ],
    output: ["分馆", "在借册数"],
    starter: "SELECT b.code, COUNT(*) AS outstanding\nFROM branches AS b\nLEFT JOIN loans AS l ON l.branch = b.code\nGROUP BY b.code\nORDER BY b.code;",
    datasets: [
      { rows: [[["E"], ["N"], ["W"]], [[1, "N", null], [2, "N", null], [3, "N", "2025-04-01"], [4, "E", "2025-04-01"]]],
        expected: [["E", 0], ["N", 2], ["W", 0]], hint: "把未归还条件放到连接条件里，保留全部分馆。计数右表中非空的借阅编号，避免把外连接补出的空行计作一本书。" },
      { rows: [[["S"], ["E"], ["M"]], [[5, "S", "2025-05-10"], [6, "S", "2025-05-11"], [7, "M", null]]],
        expected: [["E", 0], ["M", 1], ["S", 0]], hint: "从未借出和全部已还的分馆都应保留，检查右表条件是否在分组前删除了它们。" },
    ],
  },
  "mod-database-sql-l-4": {
    task: "orders 中每行是一笔订单，amount 为整数金额。只统计 status 为 paid 的订单，至少有两笔已支付订单且合计达到 100 的顾客入选。依次输出顾客、已支付笔数、合计金额。先按合计降序，金额相同时按顾客名升序。",
    tables: [{ name: "orders", columns: ["customer TEXT", "amount INTEGER", "status TEXT"] }],
    output: ["顾客", "笔数", "合计金额"],
    starter: "SELECT customer, COUNT(*) AS n, SUM(amount) AS total\nFROM orders\nGROUP BY customer\nORDER BY total DESC, customer;",
    datasets: [
      { rows: [[["Bo", 50, "paid"], ["Bo", 70, "paid"], ["Ada", 100, "paid"], ["Ada", 20, "paid"], ["Chi", 150, "paid"], ["Dee", 80, "paid"], ["Dee", 30, "void"]]],
        expected: [["Ada", 2, 120], ["Bo", 2, 120]], hint: "先用 WHERE 去掉未支付订单，再在 HAVING 中同时检查笔数和金额；金额相同时按姓名排序。" },
      { rows: [[["Jo", 0, "paid"], ["Jo", 100, "paid"], ["Kim", 40, "paid"], ["Kim", 59, "paid"], ["Lin", 60, "paid"], ["Lin", 50, "paid"], ["Lin", 5, "paid"]]],
        expected: [["Lin", 3, 115], ["Jo", 2, 100]], hint: "正好 100 也符合条件；金额为零的已支付订单仍计一笔。" },
    ],
  },
} satisfies Record<keyof typeof catalog, QueryExercise>;
