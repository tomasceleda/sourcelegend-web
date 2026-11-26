#!/bin/sh
# The stand-in for `claude` in record and view: no Claude time is ever spent. Any call is logged and fails.
echo "$(date -Is) $*" >> "${CAPTURE_CLAUDE_LOG:?}"
echo "capture: this app runs without Claude (record or view), so nothing was sent. While recording, it means a clip needs something generate did not make." >&2
exit 97
