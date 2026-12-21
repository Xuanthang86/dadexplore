import { spawn } from 'node:child_process'
import { readFile, writeFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceConfig = path.join(root, 'wrangler.jsonc')
const generatedConfig = path.join(root, '.wrangler.deploy.json')
const databaseId = (process.env.CLOUDFLARE_D1_DATABASE_ID || '').trim()

if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(databaseId)) {
  console.error(
    'Missing or invalid CLOUDFLARE_D1_DATABASE_ID. Set it in Cloudflare Workers Builds > Build variables or Secrets to the ID of the existing dad-explore-db D1 database.'
  )
  process.exit(1)
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: process.env,
    })
    child.once('error', reject)
    child.once('exit', code => {
      if (code === 0) resolve()
      else reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`))
    })
  })
}

try {
  const raw = await readFile(sourceConfig, 'utf8')
  const config = JSON.parse(raw)
  const database = config.d1_databases?.find(item => item.binding === 'DB')
  if (!database) throw new Error('wrangler.jsonc must declare the DB D1 binding.')

  database.database_id = databaseId
  await writeFile(generatedConfig, JSON.stringify(config, null, 2) + '\n', 'utf8')

  const configArg = ['--config', generatedConfig]
  console.log('Applying pending D1 migrations to the remote dad-explore-db database...')
  await run('npx', ['wrangler', 'd1', 'migrations', 'apply', database.database_name, '--remote', ...configArg])

  console.log('Deploying DAD Explore Worker and static assets...')
  await run('npx', ['wrangler', 'deploy', ...configArg])
  console.log('DAD Explore deployment completed successfully.')
} catch (error) {
  console.error('\nDAD Explore deployment failed:', error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  await rm(generatedConfig, { force: true })
}
