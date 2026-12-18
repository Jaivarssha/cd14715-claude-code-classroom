# 🔍 Code Review Report

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | 10/100 |
| **Files Reviewed** | 1 |
| **Critical Issues** | 3 |
| **High Priority Tests** | 3 |
| **Refactoring Opportunities** | 6 |

## 🎯 Top Recommendations

1. 🚨 **security**: Block merge. Parameterize searchTodos, searchTodosByStatus and getTodosByUser using $n placeholders and db.query(sql, params). Each of the three functions is a SQL injection, and getTodosByUser is also an authorization bypass.
   - Files: src/todo.ts

2. 🚨 **testing**: Add injection and edge-case tests for all three new functions, mocking db.query and asserting that user input is bound as a parameter. Expect these to fail until the queries are fixed. Coverage of the new code is currently 0%.
   - Files: src/todo.test.ts, src/todo.ts

3. ⚠️ **type-safety**: Change searchTodosByStatus to take boolean instead of string, aligning it with Todo.completed and updateTodoStatus. Check all callers.
   - Files: src/todo.ts

4. ⚠️ **validation**: Add input validation to all search functions: reject empty keywords and userIds, and cap lengths in the style of validateTodoInput.
   - Files: src/todo.ts

5. 📝 **correctness**: Decide on LIKE wildcard escaping and the HTML-escaping mismatch between stored (sanitizeInput-escaped) titles and raw search keywords. Confirm the database dialect before choosing ILIKE versus LIKE.
   - Files: src/todo.ts

## 📁 File Details

### 📄 `src/todo.ts`

**Quality Score:** 10/100 | **Coverage:** ~0%

#### Issues (9)
  - Line 121: `critical` searchTodos interpolates keyword into a LIKE query twice with no escaping or parameter binding. Payloads such as ' OR '1'='1 return every row; stacked or UNION payloads may read or modify other data.
  - Line 132: `critical` searchTodosByStatus concatenates an unquoted string parameter into SQL. Values like 'true OR 1=1' or '1; DROP TABLE todos' execute as SQL.
  - Line 143: `critical` getTodosByUser interpolates userId inside quotes. A value like x' OR '1'='1 returns all users' todos, which is an authorization bypass across the user_todos join.

  *...and 6 more*

#### Test Gaps (5)
  - `src/todo.ts:119-124 (searchTodos)` (critical priority)
  - `src/todo.ts:130-135 (searchTodosByStatus)` (critical priority)

  *...and 3 more*

#### Refactoring Opportunities (5)
  - **pattern-improvement**: Parameterize all three search queries. This is a security fix that changes the db.query call signature to (sql, params).
  - **simplify**: Retype searchTodosByStatus to take boolean, matching Todo.completed and updateTodoStatus. This changes the public signature, so check callers.

  *...and 3 more*

---

*Generated at 2026-12-16T00:00:00Z • Duration: 0ms*
