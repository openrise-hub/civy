export function layerSrc(filename: string): string {
  return `/landing/layers/md/${filename}`;
}

export function layerSrcSet(filename: string): string {
  return `/landing/layers/sm/${filename} 960w, /landing/layers/md/${filename} 1440w, /landing/layers/${filename} 2560w`;
}
