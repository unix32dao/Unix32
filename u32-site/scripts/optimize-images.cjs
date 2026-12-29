const imagemin = require('imagemin');
const imageminWebp = require('imagemin-webp');

(async () => {
  await imagemin(['public/images/*.jpg'], {
    destination: 'public/images',
    plugins: [imageminWebp({ quality: 80 })]
  });
  console.log('Images optimized');
})();