// Keep all four languages for this book so language changes remain synchronous.
const nights = import.meta.glob('./night/*.json', { import: 'default' });
const leads = import.meta.glob('./leads/*.json', { import: 'default' });
export async function loadEdition(book) {
  const [night, custom] = await Promise.all([
    nights[`./night/${book}.json`](),
    leads[`./leads/${book}.json`](),
  ]);
  return { night, leads: custom };
}
