# V24 offline document embeddings

Opt in with the E5 image and compose.yml overlay. The default Gemini and OpenAI configurations are unchanged. Text generation still uses the configured LLM.

From ai-service, run `bash preview-e5/fetch.sh` then build with `docker build -f preview-e5/Dockerfile .` on the V24 host with the pinned base image. Run check.py on stdin with Python inside a separate offline container. Keep one AI worker per container to limit memory use.

Before switching providers, pipe the following PostgreSQL COPY output into index_v24.py on the isolated E5 image with /app on PYTHONPATH. Write stdout to a private file outside the checkout. Make it readable by the service user only. Set V24_E5_INDEX to its absolute host path. Never commit the index or model files.

```sql
COPY (SELECT encode(convert_to(chunk_text,'UTF8'),'hex')
      FROM document_chunks WHERE embedding_model='gemini-embedding-001') TO STDOUT;
```

Rebuild this index if Gemini writes more chunks or the model changes. New E5 uploads are indexed directly in V24. The retriever checks the live course, selected materials and completed status before ranking. Retain the overlay when rebuilding or restarting services. Switching back to Gemini alone excludes new E5 chunks from vector searches.
