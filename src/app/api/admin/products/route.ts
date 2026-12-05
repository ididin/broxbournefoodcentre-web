import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const products = await prisma.product.findMany({
            orderBy: { storeOrder: 'asc' },
            include: { 
                categoryRef: true,
                variants: {
                    orderBy: { sortOrder: 'asc' }
                }
            }
        });
        return NextResponse.json(products);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
    }
}

function parsePromoDate(value: unknown, boundary: 'start' | 'end'): Date | null {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return null;
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            return new Date(
                boundary === 'start'
                    ? `${trimmed}T00:00:00.000Z`
                    : `${trimmed}T23:59:59.999Z`
            );
        }
        const parsed = new Date(trimmed);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { name, description, price, promoPrice, isPromoted, promoStartDate, promoEndDate, imageUrl, category, categoryId, brand, barcode, stockOut, isBestSeller, storeOrder, sellType, variants } = body;

        const parsedStart = parsePromoDate(promoStartDate, 'start');
        const parsedEnd = parsePromoDate(promoEndDate, 'end');
        if (parsedStart && parsedEnd && parsedEnd < parsedStart) {
            return NextResponse.json({ error: 'Promotion end date cannot be earlier than start date' }, { status: 400 });
        }

        const newProduct = await prisma.product.create({
            data: {
                name,
                description,
                price: Number(price),
                promoPrice: promoPrice ? Number(promoPrice) : null,
                isPromoted: isPromoted || false,
                promoStartDate: parsedStart,
                promoEndDate: parsedEnd,
                imageUrl,
                category,
                categoryId: categoryId === '' ? null : categoryId,
                brand,
                barcode: barcode || null,
                stockOut: stockOut || false,
                isBestSeller: isBestSeller || false,
                storeOrder: storeOrder || 0,
                sellType: sellType || 'PIECE',
                variants: variants && sellType === 'WEIGHT' ? {
                    create: variants.map((v: any, index: number) => ({
                        weightLabel: v.weightLabel,
                        price: Number(v.price),
                        promoPrice: v.promoPrice ? Number(v.promoPrice) : null,
                        sortOrder: index
                    }))
                } : undefined
            }
        });
        return NextResponse.json(newProduct, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
    }
}

export async function PUT(req: Request) {
    try {
        const body = await req.json();
        const { id, name, description, price, promoPrice, isPromoted, promoStartDate, promoEndDate, imageUrl, category, categoryId, brand, barcode, stockOut, isBestSeller, storeOrder, sellType, variants } = body;

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;
        if (price !== undefined) updateData.price = Number(price);
        if (promoPrice !== undefined) updateData.promoPrice = promoPrice ? Number(promoPrice) : null;
        if (isPromoted !== undefined) updateData.isPromoted = isPromoted;
        if (promoStartDate !== undefined) updateData.promoStartDate = parsePromoDate(promoStartDate, 'start');
        if (promoEndDate !== undefined) updateData.promoEndDate = parsePromoDate(promoEndDate, 'end');
        if (updateData.promoStartDate && updateData.promoEndDate && updateData.promoEndDate < updateData.promoStartDate) {
            return NextResponse.json({ error: 'Promotion end date cannot be earlier than start date' }, { status: 400 });
        }
        if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
        if (category !== undefined) updateData.category = category;
        if (categoryId !== undefined) updateData.categoryId = categoryId === '' ? null : categoryId;
        if (brand !== undefined) updateData.brand = brand;
        if (barcode !== undefined) updateData.barcode = barcode === '' ? null : barcode;
        if (stockOut !== undefined) updateData.stockOut = stockOut;
        if (isBestSeller !== undefined) updateData.isBestSeller = isBestSeller;
        if (storeOrder !== undefined) updateData.storeOrder = storeOrder;
        if (sellType !== undefined) updateData.sellType = sellType;

        // Easiest way to update variants is to delete existing and recreate
        if (variants !== undefined) {
            updateData.variants = {
                deleteMany: {},
                create: variants.map((v: any, index: number) => ({
                    weightLabel: v.weightLabel,
                    price: Number(v.price),
                    promoPrice: v.promoPrice ? Number(v.promoPrice) : null,
                    sortOrder: index
                }))
            };
        }

        const updatedProduct = await prisma.product.update({
            where: { id },
            data: updateData
        });
        return NextResponse.json(updatedProduct);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    try {
        const { id } = await req.json();
        await prisma.product.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
    }
}
