import { z } from "zod";

/** Catalog, offers, search and part request shapes from the API (Backend specs B07, B08, B10, B10b). */
const Names = { nameEn: z.string(), nameAr: z.string() };
export const CONDITIONS = ["new", "used", "refurbished"] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  children: Category[];
}
export const CategorySchema: z.ZodType<Category> = z.lazy(() =>
  z.object({ id: z.string(), slug: z.string(), ...Names, children: z.array(CategorySchema) }),
);
export const CategoriesResponseSchema = z.object({ items: z.array(CategorySchema) });

export const PartDetailSchema = z.object({
  id: z.string(),
  slug: z.string(),
  ...Names,
  categoryId: z.string(),
  descriptionEn: z.string().nullable(),
  descriptionAr: z.string().nullable(),
  /** Free-form JSON from the catalog; only plain values are shown. */
  attributes: z.record(z.string(), z.unknown()),
  category: z.object({ id: z.string(), slug: z.string(), ...Names }),
  numbers: z.array(
    z.object({
      number: z.string(),
      kind: z.enum(["oem", "aftermarket"]),
      brand: z.object({ id: z.string(), slug: z.string(), ...Names }),
    }),
  ),
  fitments: z.array(
    z.object({
      generationId: z.string(),
      variantId: z.string().nullable(),
      vehicleType: z.enum(["car", "motorcycle"]),
      make: z.object(Names),
      model: z.object(Names),
      generation: z.object({ ...Names, yearFrom: z.number().int(), yearTo: z.number().int().nullable() }),
      variant: z.object(Names).nullable(),
      yearFrom: z.number().int().nullable(),
      yearTo: z.number().int().nullable(),
      confidence: z.number().int().min(0).max(100),
      notesEn: z.string().nullable(),
      notesAr: z.string().nullable(),
    }),
  ),
});
export type PartDetail = z.infer<typeof PartDetailSchema>;
export const PartResponseSchema = z.object({ part: PartDetailSchema });

export const ListedOfferSchema = z.object({
  id: z.string(),
  condition: z.enum(CONDITIONS),
  pricePiastres: z.number().int().positive(),
  availableQuantity: z.number().int().min(1),
  warrantyDays: z.number().int().min(0),
  notes: z.string().nullable(),
  photos: z.array(z.object({ url: z.string().startsWith("/v1/files/") })),
  shop: z.object({ id: z.string(), name: z.string() }),
  branch: z.object({ id: z.string(), area: z.string() }),
  updatedAt: z.string(),
});
export type ListedOffer = z.infer<typeof ListedOfferSchema>;
export const OffersResponseSchema = z.object({ items: z.array(ListedOfferSchema) });

export const FITS = ["exact", "generation", "check_engine"] as const;
export type Fit = (typeof FITS)[number];

export const SearchHitSchema = z.object({
  part: z.object({ id: z.string(), slug: z.string(), ...Names, categoryId: z.string() }),
  offers: z.object({
    count: z.number().int().min(0),
    minPricePiastres: z.number().int().nullable(),
    maxPricePiastres: z.number().int().nullable(),
    conditions: z.array(z.enum(CONDITIONS)),
  }),
  fit: z.enum(FITS).nullable(),
});
export type SearchHit = z.infer<typeof SearchHitSchema>;
export const SearchResponseSchema = z.object({ items: z.array(SearchHitSchema), page: z.number().int(), hasMore: z.boolean() });
export type SearchResponse = z.infer<typeof SearchResponseSchema>;

export const PartRequestSchema = z.object({
  id: z.string(),
  query: z.string(),
  description: z.string().nullable(),
  status: z.enum(["open", "closed"]),
  createdAt: z.string(),
});
export const PartRequestResponseSchema = z.object({ request: PartRequestSchema });
