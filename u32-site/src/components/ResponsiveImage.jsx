// src/components/ResponsiveImage.jsx
import React from 'react';

const ResponsiveImage = ({ src, alt, caption, folder, baseName }) => {
  const webpSrcSet = `
    /images/${folder}/${baseName}-sm.webp 640w,
    /images/${folder}/${baseName}-md.webp 1280w,
    /images/${folder}/${baseName}.webp 1920w
  `;
  const avifSrcSet = `
    /images/${folder}/${baseName}-sm.avif 640w,
    /images/${folder}/${baseName}-md.avif 1280w,
    /images/${folder}/${baseName}.avif 1920w
  `;

  return (
    <figure>
      <img
        src={src || `/images/${folder}/${baseName}.webp`}
        srcSet={`${avifSrcSet}, ${webpSrcSet}`}
        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        alt={alt}
        title={alt}
        className="w-full brand-art object-contain aspect-[16/9]"
        loading="lazy"
        onError={(e) => {
          e.target.src = '/images/fallback-image.webp';
          console.error(`Failed to load ${baseName}`);
        }}
      />
      {caption && (
        <figcaption className="text-center text-sm text-black-400 mt-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

export default ResponsiveImage;