import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs'
mkdirSync('dist', { recursive: true })
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.woff2': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl', '.mp3': 'binary' },
})
const license = ['three', '@fontsource/barlow-condensed', '@fontsource/rajdhani']
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n')
const html = read('src/index.html', 'utf8')
  .replace('/*CSS*/', () => read('src/style.css', 'utf8'))
  .replace('/*GAME*/', () => bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + license + '</script></body>')
write('dist/index.html', html)
