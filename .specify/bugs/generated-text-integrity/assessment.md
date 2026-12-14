# Generated case text integrity

Review Study on 5632a86 persisted repeated HTML character references inside Vietnamese words and unrelated glyphs. The original provider payload was not retained. The SDK response is parsed with json.loads. The generator checks structure and topic support but accepts corrupted text. The gateway trims and persists strings, and the editor displays them as text.

Reject clear corruption at the shared case generation boundary using the existing 422 response. Avoid decoding, mutating authored content, logging provider output or increasing provider calls. Check both modes, Unicode preservation, literal technical notation and source boundaries.
