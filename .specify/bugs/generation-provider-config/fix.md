# Preserve configuration error identity
Gemini and OpenAI constructors now raise a ProviderException subtype for missing keys. Only that subtype maps to GenerationProviderUnavailableError during retrieval. No change to transient retries, credential values or the error returned for database outages.
