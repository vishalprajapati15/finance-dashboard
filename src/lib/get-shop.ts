import dbConnect from "@/lib/mongodb";
import Shop from "@/models/Shop";

export async function getShopName(shopId: string): Promise<string> {
  await dbConnect();
  const shop = await Shop.findById(shopId).lean();
  return shop?.shopName ?? "Cafe Dashboard";
}
