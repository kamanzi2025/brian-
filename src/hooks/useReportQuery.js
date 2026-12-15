import { useLiveQuery } from 'dexie-react-hooks'

/**
 * Like useLiveQuery, for report computations that depend on a date range.
 *
 * useLiveQuery keeps returning the PREVIOUS result while a new query runs,
 * so switching from "This Month" to "Last Month" briefly showed the old
 * numbers. This returns `undefined` (→ show a loading state) until the
 * result for the current arguments is ready.
 */
export function useReportQuery(compute, args) {
  const key = JSON.stringify(args)
  const tagged = useLiveQuery(
    () => compute(args).then((result) => ({ key, result })),
    [key]
  )
  return tagged?.key === key ? tagged.result : undefined
}
