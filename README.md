# 数据库系统与 SQL · OpenSkill Galaxy

学习关系模型、SQL 查询、索引、事务、范式与数据库设计，适合计算机专业学习者、数据分析和后端开发入门。

[开始学习](https://openskill-galaxy.github.io/module-database-sql/) · [学习路线](https://openskill-galaxy.github.io/module-database-sql/?page=%2Froutes) · [题库练习](https://openskill-galaxy.github.io/module-database-sql/?page=%2Fquestions) · [案例训练](https://openskill-galaxy.github.io/module-database-sql/?page=%2Fcases) · [返回主站](https://openskill-galaxy.github.io/)

本模块当前公开 **3 门课、6 节讲义、24 道练习题、3 套试卷和 1 个案例**。打开课程页可进入本章练习。题库记录最近作答结果，并在到期时给出复习入口。案例可保留草稿、导出作品和收回他人评语。

## 浏览器 SQL 实作

「键与实体关系」「连接与空值语义」「分组与聚合条件」三节讲义分别提供报名去重、分馆在借册数和复购筛选实作。学员可查看表结构、运行单条查询，再用示例数据和另一组边界数据验收查询。结果按列值和行序对照，支持查看失败原因、保留草稿和手动中止。

运行时按需载入 sql.js 1.17.0 的两个本地文件（751,972 字节）。每次用独立的内存数据库，查询执行限时 5 秒，浏览器保留缓存后可离线重做。发行包核对了 npm 登记的 SHA-512 完整性摘要。[sql.js 官方发行版](https://github.com/sql-js/sql.js/releases/tag/v1.17.0) · [随附许可](public/sqlite-runtime/1.17.0/LICENSE)

## 本地开发

使用 Node.js 22。课程、讲义和题库位于 [public/data](public/data/)，编辑后先校验再构建。

```bash
npm ci
npm run dev
node scripts/validate-data.mjs
npm run build
npm run preview
```

`main` 分支更新后由 GitHub Actions 发布到 GitHub Pages。[模块维护说明](https://github.com/openskill-galaxy/openskill-galaxy-tools/blob/main/MODULE_WORKFLOW.md) · [发布核验](https://github.com/openskill-galaxy/openskill-galaxy-tools/blob/main/GITHUB_PAGES_DEPLOY_GUIDE.md)

[MIT 许可](https://opensource.org/license/mit)。查询引擎另附 [sql.js 许可](public/sqlite-runtime/1.17.0/LICENSE)。
