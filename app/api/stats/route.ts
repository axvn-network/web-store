import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [orders, totalProducts, activeProducts, stocks, providers] = await Promise.all([
      prisma.order.findMany({
        select: { status: true, finalTotal: true },
      }),
      prisma.product.count({ where: { status: 'ACTIVE' } }),
      prisma.product.findMany({
        where: { status: 'ACTIVE' },
        select: { partnerStock: true },
      }),
      prisma.stock.findMany({
        select: { available: true },
      }),
      prisma.provider.findMany({
        select: { status: true, balance: true },
      }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.status !== 'CANCELLED' && o.status !== 'RETURNED')
      .reduce((sum, o) => sum + (o.finalTotal || 0), 0);

    const pendingOrders = orders.filter((o) => o.status === 'PENDING').length;
    const processingOrders = orders.filter((o) => o.status === 'CONFIRMED' || o.status === 'PACKING').length;
    const shippingOrders = orders.filter((o) => o.status === 'SHIPPING').length;
    const completedOrders = orders.filter((o) => o.status === 'COMPLETED').length;
    const lowStockCount =
      stocks.filter((s) => s.available <= 5).length ||
      activeProducts.filter((p) => (p.partnerStock ?? 50) <= 5).length;
    const totalProviderBalance = providers.reduce((s, p) => s + Number(p.balance || 0), 0);

    return NextResponse.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders: orders.length,
        pendingOrders,
        processingOrders,
        shippingOrders,
        completedOrders,
        totalProducts,
        lowStockCount,
        totalProviderBalance,
        activeProviders: providers.filter((p) => p.status === 'active').length,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
