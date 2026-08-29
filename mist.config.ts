import { defineConfig } from 'mist-kit'

export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dbCredentials: {
    url: process.env.MONGODB_URL ?? 'mongodb://127.0.0.1:27017/hono_mist?directConnection=true',
  },
})
