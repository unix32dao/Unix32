import imagemin from 'imagemin';
import imageminWebp from 'imagemin-webp';
import { renameSync } from 'fs';

(async () => {
  // 生成大图 (原始尺寸)
  await imagemin(['public/images/fallback-image.jpg'], {
    destination: 'public/images',
    plugins: [imageminWebp({ quality: 80 })]
  }).then(files => {
    files.forEach(file => {
      renameSync(file.destinationPath, 'public/images/whitepaper-illustration.webp');
    });
  });

  // 生成中图 (1280px)
  await imagemin(['public/images/fallback-image.jpg'], {
    destination: 'public/images',
    plugins: [imageminWebp({ quality: 80, resize: { width: 1280, height: 0 } })]
  }).then(files => {
    files.forEach(file => {
      renameSync(file.destinationPath, 'public/images/whitepaper-illustration-md.webp');
    });
  });

  // 生成小图 (640px)
  await imagemin(['public/images/fallback-image.jpg'], {
    destination: 'public/images',
    plugins: [imageminWebp({ quality: 80, resize: { width: 640, height: 0 } })]
  }).then(files => {
    files.forEach(file => {
      renameSync(file.destinationPath, 'public/images/whitepaper-illustration-sm.webp');
    });
  });

  console.log('Whitepaper images optimized');
})();