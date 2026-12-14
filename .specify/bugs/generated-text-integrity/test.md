# Verification

Baseline 5632a86. Reconstructed input from the two source files, three persisted cited chunks and topic. No named entities there. Four editor fields contained 8, 14, 64 and 36 named references. The title matched the pre-edit database audit event including U+1691 and U+1695. UTF-8 JSON roundtrip and previous schema preserved the corruption. Original provider response and exact prompt were not logged. Attribution to the SDK versus model remains unverified.

Local AI service isolated generation and provider regression suite passed 111 tests with one live skip. Replay of the affected draft rejected. Tests cover both modes, nested options, intact multilingual text, literal markup and cited examples. This does not establish new live model quality or human acceptance.
