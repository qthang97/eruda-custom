const path = require('path')
const fs = require('fs')
const pkg = require('../package.json')
const dist = path.resolve(__dirname, '../dist')

const notices = []
for (const name of Object.keys(pkg.devDependencies)) {
  if (!name.startsWith('eruda-')) continue

  const dir = path.dirname(require.resolve(name))
  // eruda-monitor 1.1.1 omits liriliri/eruda-monitor's LICENSE from npm.
  const license = name === 'eruda-monitor'
    ? path.join(__dirname, 'eruda-monitor.LICENSE')
    : path.join(dir, 'LICENSE')
  const text = fs.readFileSync(license, 'utf8')
  notices.push(name + '@' + pkg.devDependencies[name] + '\n\n' + text.trim())
}
fs.writeFileSync(path.join(dist, 'PLUGIN-LICENSES.txt'), notices.join('\n\n'))

delete pkg.scripts
delete pkg.overrides
delete pkg.devDependencies
fs.writeFileSync(path.join(dist, 'package.json'), JSON.stringify(pkg, null, 2))
for (const file of ['README.md', 'eruda.d.ts', 'LICENSE']) {
  fs.copyFileSync(file, path.join(dist, file))
}
