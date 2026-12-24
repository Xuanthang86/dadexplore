/**
 * Removes solid edge-connected backgrounds (white, light gray, or uniform color)
 * from a logo image using canvas flood-fill from the four borders.
 * Internal colors matching the background are preserved unless connected to an edge.
 */
export async function removeImageBackgroundToFile(
  file: File,
  tolerance = 38
): Promise<File> {
  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode image'))
      el.src = bitmapUrl
    })

    const w = img.naturalWidth || img.width
    const h = img.naturalHeight || img.height
    if (!w || !h) return file

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return file

    ctx.drawImage(img, 0, 0, w, h)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data

    // Sample background color from the four corners (averaging opaque corners)
    const corners = [
      0,
      (w - 1) * 4,
      (h - 1) * w * 4,
      ((h - 1) * w + (w - 1)) * 4,
    ]
    let sumR = 0
    let sumG = 0
    let sumB = 0
    let count = 0
    for (const i of corners) {
      if (data[i + 3] > 20) {
        sumR += data[i]
        sumG += data[i + 1]
        sumB += data[i + 2]
        count += 1
      }
    }
    if (count === 0) {
      // Corners are already transparent
      return file
    }

    const bgR = sumR / count
    const bgG = sumG / count
    const bgB = sumB / count
    const maxDist = tolerance * Math.sqrt(3)
    const featherZone = maxDist * 0.4

    const colorDist = (idx: number) => {
      const dr = data[idx] - bgR
      const dg = data[idx + 1] - bgG
      const db = data[idx + 2] - bgB
      return Math.sqrt(dr * dr + dg * dg + db * db)
    }

    const visited = new Uint8Array(w * h)
    const queue = new Int32Array(w * h)
    let head = 0
    let tail = 0

    const pushIfCandidate = (x: number, y: number) => {
      const p = y * w + x
      if (visited[p]) return
      const idx = p * 4
      if (data[idx + 3] === 0 || colorDist(idx) <= maxDist) {
        visited[p] = 1
        queue[tail++] = p
      }
    }

    for (let x = 0; x < w; x++) {
      pushIfCandidate(x, 0)
      pushIfCandidate(x, h - 1)
    }
    for (let y = 1; y < h - 1; y++) {
      pushIfCandidate(0, y)
      pushIfCandidate(w - 1, y)
    }

    while (head < tail) {
      const p = queue[head++]
      const x = p % w
      const y = (p - x) / w
      const idx = p * 4
      const dist = colorDist(idx)
      if (dist <= maxDist - featherZone) {
        data[idx + 3] = 0
      } else {
        const ratio = Math.min(1, Math.max(0, (dist - (maxDist - featherZone)) / featherZone))
        data[idx + 3] = Math.round(data[idx + 3] * ratio)
      }

      if (x > 0) pushIfCandidate(x - 1, y)
      if (x < w - 1) pushIfCandidate(x + 1, y)
      if (y > 0) pushIfCandidate(x, y - 1)
      if (y < h - 1) pushIfCandidate(x, y + 1)
    }

    ctx.putImageData(imageData, 0, 0)

    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) return file

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'logo'
    return new File([blob], `${baseName}-nobg.png`, { type: 'image/png' })
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}
