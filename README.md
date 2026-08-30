# hono-mist-sample

a small rest api dogfooding [mist](https://github.com/rellity/mist) — the drizzle-style mongodb orm — with [hono](https://hono.dev).

mist is not on npm yet, so both packages are vendored as directories in `vendor/` (bun does not link the cli bin of `file:` tarball dependencies, so folders it is). refresh them from a local mist checkout with `MIST_REPO=../mist node scripts/vendor.mjs`.

## setup

needs a mongodb replica set (transactions are used). quickest:

```sh
docker run -d --name mongo -p 27017:27017 mongo:8 --replSet rs0 --bind_ip_all
docker exec mongo mongosh --quiet --eval 'rs.initiate()'
```

then (bun, pnpm and npm all work):

```sh
bun install             # or: pnpm install / npm install
bun run migrate         # applies migrations/ to the db
bun run start:bun       # or: pnpm start:node
```

`MONGODB_URL` overrides the default `mongodb://127.0.0.1:27017/hono_mist?directConnection=true`.

troubleshooting: after pulling a `vendor/` refresh, delete `node_modules` (and `bun.lock` if you use bun) and reinstall.

## routes

| route | mist feature shown |
|---|---|
| `GET /users?q=` | `db.query` relational api: `with` + per-parent limit/orderBy, `ilike` |
| `POST /users` | `insert().returning()`, client-side defaults, `DuplicateKeyError` -> 409 |
| `GET /users/:id` | `findFirst` with relations |
| `DELETE /users/:id` | `db.transaction` (cascading delete) |
| `POST /posts` | typed `ObjectId` references |
| `GET /posts?minViews=` | `select().innerJoin()` with partial cross-collection projection |
| `POST /posts/:id/view` | update operators (`inc`) |
| `GET /stats` | `$count` + `db.aggregate` escape hatch |

## schema workflow

```sh
pnpm generate           # diff src/schema.ts against migrations/, emit a new migration
pnpm migrate            # apply pending migrations
pnpm push               # or skip files and sync the live db directly
pnpm studio             # browse the db at http://127.0.0.1:3157
```

## bun note

bun 1.3 needs `mist/bun-preload` preloaded before the mongodb driver loads (see `bunfig.toml`); bun >= 1.4 does not.
