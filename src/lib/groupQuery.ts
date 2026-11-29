type QueryError = { message: string } | null;
type QueryResult = { error: QueryError };

export async function queryGroupsWithAmountFallback<T extends QueryResult>(
  query: (columns: string) => PromiseLike<T>,
  columns: string,
) {
  const result = await query(`${columns},amount,contribution_amount`);
  if (!result.error) return result;

  const message = result.error.message.toLowerCase();
  const isMissingColumn =
    message.includes("column") &&
    (message.includes("does not exist") || message.includes("could not find") || message.includes("schema cache"));
  const missingColumn = ["contribution_amount", "amount"].find(column => message.includes(column));

  if (!isMissingColumn || !missingColumn) return result;

  const fallbackColumn = missingColumn === "amount" ? "contribution_amount" : "amount";
  return query(`${columns},${fallbackColumn}`);
}
