import { readFileSync, writeFileSync } from 'node:fs'
// Emit a companion HTML file for offline review without a module server.
export default {
  base: './',
  build: { assetsInlineLimit: 100000, chunkSizeWarningLimit: 600 },
  plugins: [
    {
      name: 'offline-copy',
      apply: 'build',
      closeBundle() {
        const read = (path) => readFileSync('dist/' + path, 'utf8')
        const html = read('index.html')
          .replace(
            /<link rel="stylesheet" crossorigin href="([^"]+)">/,
            (_, path) => '<style>' + read(path) + '</style>',
          )
          .replace(
            /<script type="module" crossorigin src="([^"]+)"><\/script>/,
            (_, path) =>
              '<script type="module">' + read(path).replaceAll('</script', '<\\/script') + '</script>',
          )
        writeFileSync('dist/Heliconia.html', html)
      },
    },
  ],
}
