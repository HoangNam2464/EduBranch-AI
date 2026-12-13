# TC-API-009 · Multipart filename decoding
P2. Chrome preserves the Vietnamese filename in the picker, but the default multipart decoder interprets UTF-8 bytes as Latin-1. The original filename then displays incorrectly after reload and in AI Studio. The UUID-based object key is unaffected. Decode only round-trippable byte strings in the upload controller.
