from __future__ import annotations

import os

# A non-placeholder token so internal-auth endpoints can be exercised in tests.
# Set before any `app` import so the cached Settings pick it up.
TEST_INTERNAL_TOKEN = "test-internal-token-0123456789"
os.environ["INTERNAL_SERVICE_TOKEN"] = TEST_INTERNAL_TOKEN
