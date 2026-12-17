# DTU release and recovery

Use the approval and CI checks in README.md. A changed migration set blocks
the automated path. Keep the last-good marker intact. Rehearse the migration
and restore under maintenance before scheduling a supervised cutover.

1. Record current image IDs, Compose inputs, mounts (including /progress),
   migration history, account and attempt counts. Pin the old images locally.
   Stop new writes and drain all uploads. Take fresh PostgreSQL and MinIO
   backups together and verify checksums and restore into an isolated database.
   Keep the original E5 index and progress files with the recovery point.
2. Copy model.onnx and tokenizer.json from the running AI container into a
   private host directory. Compare both SHA256 values to preview-e5/fetch.sh.
   Copy the mounted legacy.json there. Allow the container user read access.
   Merge compose.dtu-e5.yml into the existing host override, supplying DTU_E5_DIR
   in the host env file. Preserve existing network, proxy and storage settings.
   Render the three release files in deploy-vps.sh order and run the host
   validator with live volume checks. Confirm the effective model, mount,
   top-k and both timeouts. Run ai-service/preview-e5/check.py via stdin on
   the new isolated image with the same mount and no network. Verify OCR on
   a scanned page. New progress uses the V25 database fields. Do not discard
   the previous /progress directory.
3. Apply V25 through V27 through the migration runner. Compare catalog, faculty,
   enrollment and attempt counts. Smoke test login, material progress, retrieval
   and draft generation before reopening traffic. AI scope checking sends
   excerpts to Gemini when LECTURE_SCOPE_AI is enabled, even with local E5.
4. Handle legacy cleanup separately. Freeze the approved preflight ID and
   object-key list. Exclude newer uploads, shared keys and in-flight records.
   Reconcile each record and blob with the fresh backup before deletion.
   Deletion redacts linked case excerpts. Check retained cases and attempts,
   rebuild the private E5 index per ai-service/preview-e5/README.md and restart
   the AI service to invalidate cached vectors. Verify removed keys are absent.
5. On failure keep traffic closed. Restore matching database, objects, host
   configuration, index and progress from the same recovery point. Restart
   the pinned previous images, verify login, health, material download and
   stored attempts against the baseline, then reopen traffic.
