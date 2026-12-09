import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import GroceryDeliveryClient, {
  CleanCategory,
  CleanProduct,
} from './GroceryDeliveryClient';

import { DELIVERY_POSTCODES_SHORT } from '@/lib/delivery-areas';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `Online Grocery Delivery ${DELIVERY_POSTCODES_SHORT} | Fresh Local Supermarket`,
  description:
    `Order fresh fruit & veg, dairy, bakery, pantry staples, snacks, and soft drinks online from Broxbourne Food Centre. Fast 24-hour doorstep delivery across ${DELIVERY_POSTCODES_SHORT} (Enfield, Barnet, Potters Bar, Cheshunt, Waltham Cross, Waltham Abbey, Broxbourne, Hoddesdon, Ware, Hertford & Harlow). Free delivery over £20.`,
  alternates: {
    canonical: 'https://broxbournefoodcentre.com/grocery-delivery',
  },
};

const RESTRICTED_CATEGORY_REGEX =
  /\b(tobacco|cigarette|cigarettes|vape|vapes|nicotine|snus|smoking|smoke|cigar|cigars|alcohol|alcoholic|beer|beers|wine|wines|whiskey|whisky|raki|rakı|coctail|cocktail|cocktails|vodka|gin|rum|tequila|brandy|liqueur|cider|champagne|prosecco|spirits?|off[\s-]?licence)\b/i;

const RESTRICTED_PRODUCT_REGEX =
  /\b(tobacco|cigarette|cigarettes|vape|vapes|nicotine|snus|pablo|velo|zyn|elf\s*bar|lost\s*mary|rolling\s*paper|rizla|lighter|cigar|cigars|marlboro|benson|amber\s*leaf|golden\s*virginia|sterling|mayfair|lambert|silk\s*cut|beer|wine|whiskey|whisky|raki|rakı|vodka|gin|rum|tequila|brandy|liqueur|cider|champagne|prosecco|spirits?|efes|carling|stella|heineken|budweiser|corona|guinness|smirnoff|jack\s*daniels|bacardi|baileys|absolut|gordon'?s)\b/i;

function isRestrictedCategory(name: string): boolean {
  return RESTRICTED_CATEGORY_REGEX.test(name);
}

function isRestrictedProduct(categoryName: string, productName: string): boolean {
  return (
    RESTRICTED_CATEGORY_REGEX.test(categoryName) ||
    RESTRICTED_PRODUCT_REGEX.test(productName)
  );
}

export default async function GroceryDeliveryPage() {
  const [rawCategories, rawProducts] = await Promise.all([
    prisma.category.findMany({
      orderBy: { storeOrder: 'asc' },
    }),
    prisma.product.findMany({
      where: {
        stockOut: false,
        price: { gt: 0 },
      },
      include: {
        categoryRef: true,
        variants: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: [{ isBestSeller: 'desc' }, { storeOrder: 'asc' }],
    }),
  ]);

  const cleanCategoriesRaw = rawCategories.filter(
    (c) => !isRestrictedCategory(c.name)
  );
  const cleanCategoryIds = new Set(cleanCategoriesRaw.map((c) => c.id));

  const topLevel = cleanCategoriesRaw.filter((c) => !c.parentId);
  const categories: CleanCategory[] = topLevel.map((parent) => ({
    id: parent.id,
    name: parent.name,
    subcategories: cleanCategoriesRaw
      .filter((c) => c.parentId === parent.id)
      .map((c) => c.name),
  }));

  const products: CleanProduct[] = rawProducts
    .filter((p) => {
      const catName = p.categoryRef?.name || p.category || 'Groceries';
      if (p.categoryId && !cleanCategoryIds.has(p.categoryId)) return false;
      return !isRestrictedProduct(catName, p.name);
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      category: p.categoryRef?.name || p.category || 'Groceries',
      price: p.price,
      promoPrice: p.promoPrice,
      isPromoted: p.isPromoted,
      promoStartDate: p.promoStartDate ? p.promoStartDate.toISOString() : null,
      promoEndDate: p.promoEndDate ? p.promoEndDate.toISOString() : null,
      isBestSeller: p.isBestSeller,
      imageUrl: p.imageUrl,
      stockOut: p.stockOut,
      sellType: p.sellType as 'PIECE' | 'WEIGHT',
      variants: p.variants.map((v) => ({
        weightLabel: v.weightLabel,
        price: v.price,
        promoPrice: v.promoPrice,
      })),
    }));

  // Only keep categories that actually have at least 1 clean product
  const populatedCategories = categories.filter((cat) =>
    products.some(
      (p) => p.category === cat.name || cat.subcategories.includes(p.category)
    )
  );

  return (
    <GroceryDeliveryClient
      categories={populatedCategories}
      products={products}
    />
  );
}
