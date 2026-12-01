import type { Metadata } from 'next';
import { DELIVERY_POSTCODES_SHORT } from '@/lib/delivery-areas';

export const metadata: Metadata = {
  title: `Online Supermarket & Grocery Shopping | ${DELIVERY_POSTCODES_SHORT}`,
  description:
    `Order fresh fruit & veg, dairy, bakery, international foods, snacks, and drinks online from your local delivery market. Fast 24h home delivery across ${DELIVERY_POSTCODES_SHORT} (Enfield, Barnet, Potters Bar, Cheshunt, Waltham Cross, Waltham Abbey, Broxbourne, Hoddesdon, Ware, Hertford & Harlow).`,
  keywords: [
    'online grocery shopping',
    'shopping supermarket near me',
    'delivery market near me',
    'grocery delivery Broxbourne',
    'supermarket delivery Hoddesdon',
    'grocery delivery Enfield Barnet Potters Bar',
    'grocery delivery Hertford Ware Harlow',
    'food shopping EN1-EN11 SG11-SG13 CM17-CM20',
  ],
  alternates: {
    canonical: 'https://broxbournefoodcentre.com/shop',
  },
};

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
