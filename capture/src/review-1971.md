# Review of RabbitMQ .NET client #1971, "Fix spurious RPC continuation timeouts under concurrent load"

The review comments of https://github.com/rabbitmq/rabbitmq-dotnet-client/pull/1971, copied as they were posted. They were
written on earlier revisions of the pull request; the author's reply follows each.

## R1. The bare catches record a timed-out RPC for failures that are not a timeout

- Severity: major
- Where: `projects/RabbitMQ.Client/Impl/Channel.cs`, `BasicCancelAsync` and `QueueDeclareAsync`, the catch around `await k`
  that calls `RpcCanceled`
- Code: `await ModelSendAsync(in method, k.CancellationToken)`, followed by a comment explaining why only a failure while
  awaiting the response should record
- Comment: I don't get this. Couldn't we simply do a closer matching catch then the extra comment might not be necessary?
- Reply: You're right, done. Eighteen of the twenty `RpcCanceled` sites already caught `OperationCanceledException`; this one and
  `BasicConsumeAsync` were the only bare catches, which is exactly why they needed the long comment. Narrowing them also fixed
  something latent. Only a continuation timeout should record a late response, and `HandleContinuationTimeout` calls
  `TrySetCanceled` before `TrySetException`, so a timeout arrives as `TaskCanceledException`. The bare catch was additionally
  recording for `OperationInterruptedException` from channel shutdown, the unexpected-command `InvalidOperationException`, and
  the `BugFound` `InvalidOperationException`.

## R2. The trim loop reads `ConcurrentQueue.Count`, which is not cheap

- Severity: minor
- Where: `projects/RabbitMQ.Client/Impl/RpcContinuationQueue.cs`, `RpcCanceled`, the bound on `_timedOutRpcs`
- Code: `while (_timedOutRpcs.Count > MaxTimedOutRpcs && _timedOutRpcs.TryDequeue(out _))`
- Comment: `ConcurrentQueue<T>.Count` is not necessarily a cheap atomic field read. Once the queue spans multiple segments,
  obtaining the count may acquire the cross-segment lock and inspect segment positions. For context, we previously had a regular
  queue here, but replaced it in #1939 with a single struct, because the design assumption was that there could only ever be one
  timed-out RPC awaiting a late response. This change necessarily revisits that assumption. Since RPC cancellations still appear
  to be serialized by the channel's RPC semaphore and each call enqueues only one record, can this queue ever exceed the limit by
  more than one entry at this point? If not, could the "while" be an "if"?
- Reply: Fixed, the `while` is now an `if`. All 20 `RpcCanceled` call sites are inside the `_rpcSemaphore` block and each
  enqueues one entry, so the bound can only be exceeded by one. And yes, #1939's assumption is the bug: the semaphore serializes
  requests, not the broker's replies, so two timeouts in a row leave two responses in flight and the single slot dropped the
  first.

## R3. Clear the queue on shutdown by replacing it, not draining it

- Severity: minor
- Where: `projects/RabbitMQ.Client/Impl/RpcContinuationQueue.cs`, `HandleChannelShutdown`
- Code: `while (_timedOutRpcs.TryDequeue(out _))`
- Comment: Given the comment that no more frames can arrive and these records are no longer useful, could we clear this by
  atomically replacing the queue instead of draining it? A concurrent operation could still enqueue into the detached queue, but
  that should be harmless during shutdown. This would also avoid the conditional implementation needed for frameworks where
  `ConcurrentQueue<T>.Clear()` is unavailable.
- Reply: Adopted, that's nicer. It replaces the drain loop and avoids needing `ConcurrentQueue<T>.Clear()`, which netstandard2.0
  doesn't have. The field is no longer `readonly` as a result.

## R4. `TimedOutRpc` could be a record struct with equality instead of `Matches`

- Severity: minor
- Where: `projects/RabbitMQ.Client/Impl/RpcContinuationQueue.cs`, `ShouldIgnoreCommand` and the struct `TimedOutRpc`
- Code: `return timedOut.Matches(commandId);`
- Comment: Should we make the struct a record struct with equality override and using that instead of matches? Might be
  slightly more idiomatic.
- Reply: `Matches` needs to stay a method, it's an overlap test rather than equality. Two entries sharing one command ID would
  compare equal, which isn't transitive and doesn't match `GetHashCode`.

## R5. A bound of 128 timed-out RPCs hints at a missing circuit breaker

- Severity: minor
- Where: `projects/RabbitMQ.Client/Impl/RpcContinuationQueue.cs`, the comment on `MaxTimedOutRpcs`
- Code: `// ... A channel in that state has much larger problems.`
- Comment: This comment almost indicates there should be some form of circuit breaker... but I guess that is out of scope.
- Reply: Agreed on both counts. The bound is a leak guard, not a health signal; a channel producing that many timed-out RPCs is
  already failing in a way this queue cannot fix. Worth its own issue if we want to act on it.

## R6. The tests wait in real time

- Severity: minor
- Where: `projects/Test/Unit/TestAsyncRpcContinuation.cs`, `TestTimeoutDoesNotStartAtConstruction`
- Code: `await Task.Delay(s_simulatedSemaphoreWait);`
- Comment: Reminds me that in a modern code base we could pass time provider and then all this awaiting and slowing down test
  runs would not be necessary.
- Reply: It would, yes. The blocker is that `TimeProvider` needs .NET 8 or a `Microsoft.Bcl.TimeProvider` reference, and
  netstandard2.0 is still a hard requirement here, so it is a dependency decision rather than a refactor, and not one to make
  inside a bugfix PR.
