# 🔍 Code Review Report: udacity/cd14715-simple-todo-app#2

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | 20/100 |
| **Files Reviewed** | 1 |
| **Critical Issues** | 3 |
| **High Priority Tests** | 3 |
| **Refactoring Opportunities** | 2 |

## 🎯 Top Recommendations

1. 🚨 **SQL injection**: Replace all caller-input string interpolation/concatenation in the three added queries with bound parameters before merging.
   - Files: src/todo.ts

2. ⚠️ **Security regression tests**: Add adversarial-input tests for searchTodos, searchTodosByStatus, and getTodosByUser that assert inputs are passed as parameters.
   - Files: src/todo.ts, src/todo.test.ts

## 📁 File Details

### 📄 `src/todo.ts`

**Quality Score:** 20/100 | **Coverage:** ~0%

#### Issues (3)
  - Line 121: `critical / security` searchTodos interpolates the user-controlled keyword directly into a LIKE query, allowing SQL injection.
    - **Suggested fix:** Bind the search pattern as a query parameter: `const pattern = `%${keyword}%`; await db.query('SELECT * FROM todos WHERE title LIKE $1 OR description LIKE $1', [pattern]);`.
  - Line 132: `critical / security` searchTodosByStatus concatenates the completed argument into SQL without validation or parameter binding.
    - **Suggested fix:** Accept a boolean and use `await db.query('SELECT * FROM todos WHERE completed = $1', [completed]);`.
  - Line 143: `critical / security` getTodosByUser inserts the untrusted userId into a quoted SQL string, allowing injection and potentially bypassing user scoping.
    - **Suggested fix:** Use a placeholder for userId: `await db.query('SELECT t.* FROM todos t JOIN user_todos ut ON t.id = ut.todo_id WHERE ut.user_id = $1', [userId]);`.

#### Test Gaps (4)
  - `searchTodos (line 119)` (critical priority): The existing todo test file does not test keyword search or verify that input is bound separately from SQL.
    - **Suggested test:** Mock db.query, call with a value such as `x%' OR 1=1 --`, and assert the SQL contains placeholders while the hostile value appears only in the parameters; also assert matching rows are returned.
  - `searchTodosByStatus (line 130)` (critical priority): Neither completion-state behavior nor rejection of string-based SQL input is covered.
    - **Suggested test:** Test both `true` and `false` values and assert each call uses `completed = $1` with a boolean parameter; pass an injection-shaped value and verify it is never concatenated.
  - `getTodosByUser (line 141)` (critical priority): User scoping and injection resistance are untested, despite this query crossing an authorization boundary.
    - **Suggested test:** Call with a user ID containing a quote and SQL syntax, then assert the user ID is the sole bound parameter and returned rows are limited to that user's join.
  - `searchTodos keyword boundaries (line 119)` (medium priority): Empty input and SQL LIKE wildcard characters may return unexpectedly broad result sets even after injection is fixed.
    - **Suggested test:** Specify and test empty-keyword behavior, and test `%`/`_` literals according to the intended search semantics.

#### Refactoring Opportunities (2)
  - **simplify** (high impact, searchTodos (line 121)): Use one parameterized search pattern for both columns instead of embedding caller input in SQL.
    - **Before:** `const query = `SELECT * FROM todos WHERE title LIKE '%${keyword}%' OR description LIKE '%${keyword}%'`;
const rows = await db.query(query);`
    - **After:** `const pattern = `%${keyword}%`;
const rows = await db.query('SELECT * FROM todos WHERE title LIKE $1 OR description LIKE $1', [pattern]);`
    - **Benefits:** Closes the injection vulnerability and keeps query structure separate from user input.
  - **simplify** (high impact, searchTodosByStatus and getTodosByUser (lines 130-145)): Use typed inputs and the same parameterized-query convention as the rest of the module.
    - **Before:** `const sql = "SELECT * FROM todos WHERE completed = " + completed;`
    - **After:** `export async function searchTodosByStatus(completed: boolean): Promise<Todo[]> {
  const rows = await db.query('SELECT * FROM todos WHERE completed = $1', [completed]);
  return rows as Todo[];
}`
    - **Benefits:** Prevents SQL injection, makes invalid status input unrepresentable in TypeScript, and aligns search helpers with existing safe CRUD methods.

---

*Generated at 2026-12-24T06:45:00.000Z • Duration: 0ms*
