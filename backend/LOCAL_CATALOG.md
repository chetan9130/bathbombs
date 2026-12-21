# Bathbombs local catalog

Run `npm.cmd run dev` from backend and frontend in separate terminals. Open [the local store](http://localhost:5173/collections/cash-bath-bombs). The Windows backend predev hook reuses the existing PostgreSQL 17 cluster under `%LOCALAPPDATA%\Bathbombs\pg17` on 127.0.0.1 port 55432. Development reads the ignored backend/.env.local before backend/.env. Keep both private. Other settings from .env may still use real external services.

The supplied hosted database contains Shopify import tables. The local cluster contains the full application schema. No hosted tables were migrated. Run Prisma CLI operations only with explicit local DATABASE_URL and DIRECT_URL values. The CLI does not load .env.local automatically.

## Snapshot and recovery

The local snapshot is stored at `%LOCALAPPDATA%\Bathbombs\catalog-20261221.tar.gz`. It contains catalog data only. It is independent of the repository. Restore only to an empty local application database with an existing .env.local and initialized Prisma schema. After npm ci and prisma generate, run these commands from backend with the API stopped.

```powershell
$dir = Join-Path $env:TEMP 'bathbombs-catalog-restore'
New-Item -ItemType Directory -Path $dir -ErrorAction Stop
tar.exe -xzf "$env:LOCALAPPDATA\Bathbombs\catalog-20261221.tar.gz" -C $dir
node scripts/load-catalog.cjs $dir
node scripts/sync-menu.cjs $dir
```

The loader checks snapshot counts and uses a transaction. Menu sync replaces local links for the 46 configured collections. The reference supplied 43 complete lists. Christmas Candles and Cereal Bowl Jewelry Wax Melts use existing mappings verified against the listing snapshot. Smiley Cash Soaps had no matching handles and was removed from navigation.

The reference listed 57,481 products. One draft and three zero-priced listings remain drafts. Imported inventory is for local testing. Confirm inventory, sale rules and external service settings before any production rollout. The 1,450 price exceptions or multi-price records use reference detail data. Remaining variants use the original import combinations with the reference listing price. This snapshot does not automatically track future changes.
