// Why a `claude plugin eval --json` result can't stand for the suite, or '' when every run finished and was graded.
// A usage-limit or other API error scores a run 0 without grading it, and the suite is still not marked partial.
export function incomplete(result) {
  if (!result?.cases?.length) return 'no result';
  if (result.partial) return `partial: ${result.partialReason ?? 'unfinished'}`;
  const runs = result.cases.flatMap((c) => Object.values(c.arms ?? {}).flat());
  const failed = runs.find((r) => r.error && (!r.graders?.length || /not logged in|api error|limit|credential|\b(401|403|429|5\d\d)\b/i.test(r.error)));
  return failed ? `a run did not finish: ${String(failed.error).split('\n')[0]}` : '';
}
