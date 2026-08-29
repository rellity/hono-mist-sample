import { relations } from 'mist'
import { collection, date, desc, index, int, object, objectId, string, uniqueIndex } from 'mist/mongo'

export const users = collection(
  'users',
  {
    email: string().notNull(),
    name: string().notNull(),
    profile: object({ bio: string(), location: string() }),
    createdAt: date()
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex().on(t.email)],
)

export const posts = collection(
  'posts',
  {
    title: string().notNull(),
    body: string(),
    authorId: objectId().notNull(),
    views: int().notNull().default(0),
    createdAt: date()
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index('by_views').on(desc(t.views)), index().on(t.authorId)],
)

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
}))

export const postsRelations = relations(posts, ({ one }) => ({
  author: one(users, { fields: [posts.authorId], references: [users._id] }),
}))
