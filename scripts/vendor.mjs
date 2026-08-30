// re-vendors mist and mist-kit from a local checkout of https://github.com/rellity/mist
// usage: MIST_REPO=../mist node scripts/vendor.mjs
import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const mistRepo = resolve(root, process.env.MIST_REPO ?? '../mist')
if (!existsSync(join(mistRepo, 'pnpm-workspace.yaml'))) {
  console.error(`mist repo not found at ${mistRepo}; set MIST_REPO`)
  process.exit(1)
}

const vendor = join(root, 'vendor')
const packages = [
  { source: 'mongo/core', target: 'mist' },
  { source: 'mongo/kit', target: 'mist-kit' },
]

execSync('pnpm -r build', { cwd: mistRepo, stdio: 'inherit' })

for (const { source, target } of packages) {
  const dir = join(vendor, target)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const out = execSync(`pnpm pack --pack-destination ${JSON.stringify(vendor)}`, {
    cwd: join(mistRepo, source),
    encoding: 'utf8',
  })
  const tarball = out.trim().split('\n').at(-1)
  execSync(`tar -xzf ${JSON.stringify(tarball)} -C ${JSON.stringify(dir)} --strip-components=1`)
  rmSync(tarball)

  // bun installs devDependencies of file: folder deps and mangles nested peer copies;
  // strip both so the vendored packages resolve cleanly under bun, pnpm and npm
  const manifestPath = join(dir, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  delete manifest.devDependencies
  delete manifest.scripts
  delete manifest.publishConfig
  if (target === 'mist-kit') {
    delete manifest.peerDependencies
    manifest.dependencies = { ...manifest.dependencies, mist: 'file:../mist' }
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`vendored ${target} from ${source}`)
}
