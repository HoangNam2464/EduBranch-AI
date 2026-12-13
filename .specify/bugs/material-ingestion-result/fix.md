# Upload result
Handle persisted FAILED separately from transport failures. Refresh the list, mark the file as processed unsuccessfully, include it in the error count and never replace an existing file on failure. Reuse the status label. Do not report successful replacement if deleting the old failed file failed.
