export function parseSort(query, allowedFields, fallback = 'name') {
  const sortBy = allowedFields.includes(query.sortBy) ? query.sortBy : fallback;
  const order = String(query.order || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  return { sortBy, order };
}
