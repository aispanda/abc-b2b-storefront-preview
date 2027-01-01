// Pure slice facet filtering (SCR-013 Storybook page story): the
// Filters panel (CMP-138) and product cards (CMP-137) share one
// selection, so ticking a facet actually filters the cards, same as
// the mock site Listing. Category facets are top-level segments
// ("PPE / Gloves" -> "PPE"); price facets are the register buckets.
export const EMPTY_SLICE_FILTER = { category: [], brand: [], price: '' };

export function priceBucket(price, buckets) {
  if (price == null || !buckets?.length) return null;
  return price < 10 ? buckets[0] : price <= 25 ? buckets[1] : buckets[2];
}

export function filterSliceProducts(products, sel, facets) {
  const category = sel?.category || [];
  const brand = sel?.brand || [];
  const price = sel?.price || '';
  return products.filter((p) => (!category.length || category.includes(p.category.split(' /')[0]))
    && (!brand.length || brand.includes(p.brand))
    && (!price || priceBucket(p.price, facets?.price) === price));
}
