export function getResponsiveBloggerImageSources(src: string) {
  const sizePath = /\/s\d+\//
  if (!src.includes('blogger.googleusercontent.com') || !sizePath.test(src)) return null

  const atWidth = (width: number) => src.replace(sizePath, `/s${width}/`)

  return {
    src: atWidth(800),
    srcSet: [800, 1200, 1600].map((width) => `${atWidth(width)} ${width}w`).join(', '),
  }
}
