const fs = require('node:fs');
const dir = 'dist';
let html = fs.readFileSync(dir + '/index.html', 'utf8');
html = html.replace(/<script src="([^"]+)" defer><\/script>/, (_, src) => {
  const js = fs
    .readFileSync(dir + src, 'utf8')
    .replace(/"(\/_expo\/static\/js\/web\/[^"]+\.js)"/g, (_, file) =>
      JSON.stringify('data:text/javascript;base64,' + fs.readFileSync(dir + file).toString('base64')),
    )
    .replace(/"(\/assets\/[^"]+\.(ttf|png|webp))"/g, (_, file, ext) =>
      JSON.stringify(
        'data:' +
          (ext !== 'ttf' ? 'image/' + ext : 'font/ttf') +
          ';base64,' +
          fs.readFileSync(dir + file).toString('base64'),
      ),
    );
  // Escape opening tags too. Embedded WebGL HTML must not put the outer
  // HTML parser into its double-escaped script state.
  return (
    '<script>' +
    js.replace(/<(?=script|!--)/gi, '\\x3c').replace(/<\/script/gi, '<\\/script') +
    '</script>'
  );
});
fs.writeFileSync('../Genie-mobile-preview.html', html);
