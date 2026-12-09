#!/usr/bin/env bash
# Queue time and run time of a workflow's recent runs, per run and per job, with medians and the total's p75.
# Usage: ci-timing.sh <owner/repo> <workflow-file> [count=10] [event=pull_request]
set -euo pipefail
repo=${1:?owner/repo}; workflow=${2:?workflow file}; count=${3:-10}; event=${4:-pull_request}
command -v gh >/dev/null || { echo "gh CLI is required" >&2; exit 1; }
command -v jq >/dev/null || { echo "jq is required" >&2; exit 1; }

secs='def secs(a; b): if a == null or b == null then null else ((b|fromdateiso8601) - (a|fromdateiso8601)) end;'
p75='def p75: map(select(. != null)) | sort | length as $n
  | if $n == 0 then null else .[((($n * 3) + 3) / 4 | floor) - 1] end;'
median='def median: map(select(. != null)) | sort | length as $n
  | if $n == 0 then null elif $n % 2 == 1 then .[($n-1)/2] else ((.[$n/2-1] + .[$n/2]) / 2) end;'

runs=$(gh api "repos/$repo/actions/workflows/$workflow/runs?event=$event&status=completed&per_page=$count" \
  --jq '[.workflow_runs[] | select(.conclusion == "success" or .conclusion == "failure") | .id]')
[ "$(jq length <<<"$runs")" -gt 0 ] || { echo "no completed runs for $workflow ($event)" >&2; exit 1; }

all_jobs='[]'
totals='[]'
printf '%-12s %-9s %8s %8s %8s  %s\n' run conclusion queue_s run_s total_s last_job
for id in $(jq -r '.[]' <<<"$runs"); do
  run=$(gh api "repos/$repo/actions/runs/$id")
  jobs=$(gh api --paginate "repos/$repo/actions/runs/$id/jobs?per_page=100" --jq '.jobs[]' | jq -s .)
  all_jobs=$(jq -c --argjson add "$jobs" '. + $add' <<<"$all_jobs")
  jq -rn --argjson run "$run" --argjson jobs "$jobs" "$secs"'
    ($jobs | map(select(.completed_at != null)) | max_by(.completed_at)) as $last
    | [$run.id, $run.conclusion,
       ($jobs | map(secs(.created_at; .started_at)) | max),
       ($jobs | map(secs(.started_at; .completed_at)) | max),
       secs($run.created_at; $last.completed_at),
       $last.name] | @tsv' | awk -F'\t' '{printf "%-12s %-9s %8s %8s %8s  %s\n",$1,$2,$3,$4,$5,$6}'
  totals=$(jq -c --argjson run "$run" --argjson jobs "$jobs" "$secs"'
    . + [secs($run.created_at; ($jobs | map(select(.completed_at != null)) | max_by(.completed_at)).completed_at)]' <<<"$totals")
done

# A change can leave the median alone and still remove the long waits: compare the p75 as well.
jq -r "$median $p75"' "Total, created -> last job: median \(median)s, p75 \(p75)s, max \(map(select(. != null)) | max)s over \(map(select(. != null)) | length) runs"' <<<"$totals"

echo
echo "Per job, median over the runs above (queue = created -> started, run = started -> completed):"
jq -r "$secs $median"'
  group_by(.name) | map({name: .[0].name, n: length,
    queue: (map(secs(.created_at; .started_at)) | median),
    run: (map(secs(.started_at; .completed_at)) | median)})
  | sort_by(-(.queue // 0) - (.run // 0))[]
  | [.name, .n, .queue, .run] | @tsv' <<<"$all_jobs" \
  | awk -F'\t' 'BEGIN{printf "%-50s %3s %8s %8s\n","job","n","queue_s","run_s"}{printf "%-50s %3s %8s %8s\n",$1,$2,$3,$4}'

# Completed runs hide the worst queueing: a job stuck behind the queue for hours is never "completed".
echo
echo "Runs not finished yet, $event only (seconds since each job was created):"
now=$(date -u +%s)
for status in requested waiting pending queued in_progress; do
  for id in $(gh api --paginate "repos/$repo/actions/workflows/$workflow/runs?status=$status&event=$event&per_page=100" --jq '.workflow_runs[].id'); do
    gh api --paginate "repos/$repo/actions/runs/$id/jobs?per_page=100" --jq '.jobs[]' \
      | jq -r --argjson now "$now" --arg id "$id" 'select(.status != "completed")
          | [$id, .status, ($now - (.created_at|fromdateiso8601)), .name] | @tsv'
  done
done | awk -F'\t' 'BEGIN{n=0}{n++; printf "%-12s %-11s %8s  %s\n",$1,$2,$3,$4}END{if(n==0)print "  none"}'
