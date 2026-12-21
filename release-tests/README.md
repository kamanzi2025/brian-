# release-tests: how to use these files

1. **`MARK_TEST_PROJECT.sql`**: paste it ONCE into the SQL Editor of the **TEST** Supabase project (never the real one; it refuses to run if the project holds real-looking products).
2. **`RESET_TEST_DB.sql`**: paste it into the TEST project before every test file; it refuses to run unless the marker from step 1 exists, wipes only app rows, reloads the seed and ends with a check query (expected numbers are in its comments). Afterwards clear the site data of `localhost:5176` and sign in again yourself.
3. **`01_*.md` to `12_*.md`**: each one is a ready-to-paste prompt for Claude in Chrome (one category per file); run them one at a time, each after a reset, because some of them create "TEST Btn" records and change the numbers.
4. Steps marked **BY HAND** (print dialog, file pickers, downloads, pop-up confirmations, a second device, offline mode) are yours to do; the prompt tells Claude to skip them and list them.
5. Never paste a password or a key into a prompt; the files are untracked and are meant for the TEST project only (`localhost:5176`, Supabase `jkjyjterbjvmpbrxdryl`).
