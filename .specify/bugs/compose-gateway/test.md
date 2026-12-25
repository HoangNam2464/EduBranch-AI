# Test

nginx -t passed. Recreated only the backend, observed 502 while starting and 401 for unauthenticated requests after recovery. All three UI logins returned 200. Same address assigned in the retest, so renewal to a different address remains unverified. See upstream5.txt and proxy-recreate5.txt.
