# ui-copy duplicate-text ask list

Rajeev direction 2026-12-31: ask before merging duplicates; semantic/context
variants may legitimately share text. Checker REG-COPY-013 fails if a
duplicate text is not listed here as an open ask (heading form: the text in
double quotes). Resolved entries below deliberately do not use that form, so
a future duplicate of the same text fails the checker and must be asked again.

## Resolved 2026-12-31 — owner approved merge (same context validated)

All 7 were mock vs Storybook pairs for the same screen/component context.
Storybook usages now read the shared mock.common.* key; the duplicate
storybook.* rows were deleted from ui-copy.csv (230 → 223 keys) and
screen/component mappings unioned on the canonical key.

- reviews count: storybook.card.reviews → mock.common.reviews
- applied filters: storybook.story.appliedFilters → mock.common.appliedFilters
- coupon code: storybook.buyer.couponCode → mock.common.couponCode
- product: storybook.buyer.product → mock.common.product
- promotion: storybook.summary.promotion → mock.common.promotionCoupon
- quantity: storybook.buyer.quantity → mock.common.quantity
- subtotal: storybook.buyer.subtotal → mock.common.subtotal

## Open asks

None. New duplicate text must be added here and asked before merging.
