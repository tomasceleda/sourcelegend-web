# Review of Polly #1579, "Delay pipeline disposal when still in use"

The review comments of https://github.com/App-vNext/Polly/pull/1579, copied as they were posted. They were written on an
earlier revision of the pull request; the author's reply follows each.

## R1. Loop condition `!= 0` could spin on a negative count

- Severity: minor
- Where: `src/Polly.Core/Utils/Pipeline/ExecutionTrackingComponent.cs`, `DisposeAsync`, the wait loop
- Code: `while (Interlocked.CompareExchange(ref _pendingExecutions, 0, 0) != 0)`
- Comment: Worth changing to `> 0` rather than `!= 0` just in case somehow it ended up being negative?
- Reply: sure.

## R2. Pending-execution counter is an `int`

- Severity: minor
- Where: `src/Polly.Core/Utils/Pipeline/ExecutionTrackingComponent.cs`, the field `_pendingExecutions`
- Code: `private int _pendingExecutions;`
- Comment: Worth making a `long`?
- Reply: I don't think any strategy will have that many pending executions.

## R3. No test disposes the pipeline while it runs on other threads

- Severity: major
- Where: `test/Polly.Core.Tests/Utils/Pipeline/ExecutionTrackingComponentTests.cs`
- Comment: Could we add a test that uses the strategy in a loop for a few seconds which gets triggered to dispose while it's
  running by a different thread as an extra validation on the current usage?
- Reply: Added tests that simulates multiple running tasks.
