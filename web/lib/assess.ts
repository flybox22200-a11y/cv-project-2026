import "server-only";

/** Ask the FastAPI service to process a submission. It replies 202 immediately. */
export async function triggerAssess(submissionId: string) {
  const res = await fetch(`${process.env.ASSESS_API_URL}/assess`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-secret": process.env.ASSESS_API_SECRET! },
    body: JSON.stringify({ submission_id: submissionId }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`assess API returned ${res.status}`);
}
