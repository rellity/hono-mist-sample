import { mist } from 'mist/mongo'
import { MongoClient } from 'mongodb'
import * as schema from './schema'

const url =
  process.env.MONGODB_URL ?? 'mongodb://127.0.0.1:27017/hono_mist?directConnection=true'

export const client = new MongoClient(url)
export const db = mist(client, { schema })
