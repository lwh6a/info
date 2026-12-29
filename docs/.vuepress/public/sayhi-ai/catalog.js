import { archive } from './archive.js'

export const releases = archive.filter(group => group.release)
export const latest = releases[0]
export const ticketCount = archive.reduce((count, group) => count + group.items.length, 0)
export const date = (latest?.release || archive[0].items[0].date).replaceAll('-', '.')
export const releaseGuide = group => 'release-' + group.id.toLowerCase()
export const sum = (group, key) => group.items.reduce((total, item) => total + (item[key] || 0), 0)
