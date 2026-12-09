import { NextRequest, NextResponse } from "next/server";

export const revalidate = 600;

const esc = (v: string) => v.replace(/'/g, "''");

/**
 * GET /api/prices?service=<name>&region=<armRegion>&type=<Consumption|Reservation>
 * Live SKU-level retail prices for one service, optionally scoped to a region.
 * Cached for 10 minutes per URL by the Next.js data cache.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const service = sp.get("service");
  const region = sp.get("region");
  const type = sp.get("type");
  if (!service) return NextResponse.json({ error: "service is required" }, { status: 400 });

  const filters = [`serviceName eq '${esc(service)}'`];
  if (region && region !== "all") filters.push(`armRegionName eq '${esc(region)}'`);
  if (type && type !== "all") filters.push(`priceType eq '${esc(type)}'`);

  const url = `https://prices.azure.com/api/retail/prices?$filter=${encodeURIComponent(filters.join(" and "))}`;
  try {
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = (data.Items || []).map((i: Record<string, unknown>) => ({
      sku: i.skuName,
      product: i.productName,
      meter: i.meterName,
      region: i.armRegionName,
      price: i.retailPrice,
      unit: i.unitOfMeasure,
      type: i.type,
      reservation: i.reservationTerm ?? null,
    }));
    return NextResponse.json({ service, region: region ?? "all", count: items.length, truncated: Boolean(data.NextPageLink), items });
  } catch (e) {
    return NextResponse.json({ error: `price lookup failed: ${(e as Error).message}` }, { status: 502 });
  }
}
