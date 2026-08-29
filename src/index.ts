import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { and, desc, DuplicateKeyError, eq, gte, ilike } from 'mist'
import { inc } from 'mist/mongo'
import { ObjectId } from 'mongodb'
import { db } from './db'
import { posts, users } from './schema'

const app = new Hono()

function oid(raw: string): ObjectId | undefined {
  return /^[0-9a-f]{24}$/i.test(raw) ? ObjectId.createFromHexString(raw) : undefined
}

app.get('/', (c) => c.json({ ok: true, service: 'hono-mist-sample' }))

app.get('/users', async (c) => {
  const search = c.req.query('q')
  const rows = await db.query.users.findMany({
    where: search ? ilike(users.name, `%${search}%`) : undefined,
    with: { posts: { orderBy: desc(posts.createdAt), limit: 3 } },
    orderBy: users.name,
  })
  return c.json(rows)
})

app.post('/users', async (c) => {
  const body = await c.req.json<{ email?: string; name?: string; bio?: string }>()
  if (!body.email || !body.name) return c.json({ error: 'email and name are required' }, 400)
  try {
    const [row] = await db
      .insert(users)
      .values({
        email: body.email,
        name: body.name,
        ...(body.bio ? { profile: { bio: body.bio } } : {}),
      })
      .returning()
    return c.json(row, 201)
  } catch (error) {
    if (error instanceof DuplicateKeyError) {
      return c.json({ error: 'email already taken', key: error.keyValue }, 409)
    }
    throw error
  }
})

app.get('/users/:id', async (c) => {
  const id = oid(c.req.param('id'))
  if (!id) return c.json({ error: 'invalid id' }, 400)
  const row = await db.query.users.findFirst({
    where: eq(users._id, id),
    with: { posts: true },
  })
  return row ? c.json(row) : c.json({ error: 'not found' }, 404)
})

app.delete('/users/:id', async (c) => {
  const id = oid(c.req.param('id'))
  if (!id) return c.json({ error: 'invalid id' }, 400)
  const result = await db.transaction(async (tx) => {
    const removedPosts = await tx.delete(posts).where(eq(posts.authorId, id))
    const removedUsers = await tx.delete(users).where(eq(users._id, id))
    return { users: removedUsers.deletedCount, posts: removedPosts.deletedCount }
  })
  return result.users === 0 ? c.json({ error: 'not found' }, 404) : c.json(result)
})

app.post('/posts', async (c) => {
  const body = await c.req.json<{ title?: string; body?: string; authorId?: string }>()
  const authorId = body.authorId ? oid(body.authorId) : undefined
  if (!body.title || !authorId) return c.json({ error: 'title and authorId are required' }, 400)
  const author = await db.query.users.findFirst({ where: eq(users._id, authorId) })
  if (!author) return c.json({ error: 'author not found' }, 404)
  const [row] = await db
    .insert(posts)
    .values({ title: body.title, authorId, ...(body.body ? { body: body.body } : {}) })
    .returning()
  return c.json(row, 201)
})

app.get('/posts', async (c) => {
  const minViews = Number(c.req.query('minViews') ?? 0)
  const rows = await db
    .select({ title: posts.title, views: posts.views, author: users.name })
    .from(posts)
    .innerJoin(users, eq(users._id, posts.authorId))
    .where(and(gte(posts.views, minViews)))
    .orderBy(desc(posts.views))
    .limit(20)
  return c.json(rows)
})

app.post('/posts/:id/view', async (c) => {
  const id = oid(c.req.param('id'))
  if (!id) return c.json({ error: 'invalid id' }, 400)
  const result = await db.update(posts).set({ views: inc(1) }).where(eq(posts._id, id))
  return result.matchedCount === 0 ? c.json({ error: 'not found' }, 404) : c.json({ ok: true })
})

app.get('/stats', async (c) => {
  const [userCount, postCount, topAuthors] = await Promise.all([
    db.$count(users),
    db.$count(posts),
    db.aggregate(posts, [
      { $group: { _id: '$authorId', posts: { $sum: 1 }, views: { $sum: '$views' } } },
      { $sort: { views: -1 } },
      { $limit: 5 },
    ]),
  ])
  return c.json({ userCount, postCount, topAuthors })
})

const port = Number(process.env.PORT ?? 3000)
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`listening on http://127.0.0.1:${info.port} (${process.versions.bun ? 'bun' : 'node'})`)
})
