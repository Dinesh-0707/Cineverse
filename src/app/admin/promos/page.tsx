import { prisma } from "@/lib/prisma";
import { deletePromoCode, togglePromoActive } from "@/app/actions/admin";
import PromoCodeForm from "@/components/admin/PromoCodeForm";

export default async function AdminPromosPage() {
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="text-3xl font-bold">Promo Codes</h1>
      <p className="mt-1 text-sm text-muted">
        Codes viewers can apply on the Plans page for a discount.
      </p>

      <PromoCodeForm />

      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Redemptions</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {promos.map((promo) => (
              <tr key={promo.id}>
                <td className="px-4 py-3 font-medium">{promo.code}</td>
                <td className="px-4 py-3 text-muted">{promo.discountPercent}%</td>
                <td className="px-4 py-3 text-muted">
                  {promo.redemptionCount}
                  {promo.maxRedemptions ? ` / ${promo.maxRedemptions}` : ""}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={
                      promo.active
                        ? "rounded-full border border-accent/40 px-2 py-0.5 text-xs text-accent"
                        : "rounded-full border border-border px-2 py-0.5 text-xs text-muted"
                    }
                  >
                    {promo.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-3">
                    <form action={togglePromoActive}>
                      <input type="hidden" name="promoId" value={promo.id} />
                      <button type="submit" className="text-muted hover:text-foreground">
                        {promo.active ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                    <form action={deletePromoCode}>
                      <input type="hidden" name="promoId" value={promo.id} />
                      <button type="submit" className="text-muted hover:text-accent">
                        Delete
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {promos.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  No promo codes yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
