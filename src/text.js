export function titleOf(name) {
  return name.replace(/ del año$/i, '')
}

export function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`
}
