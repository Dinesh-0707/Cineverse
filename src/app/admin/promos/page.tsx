import { prisma } from "@/lib/prisma";
import { deletePromoCode, togglePromoActive } from "@/app/actions/admin";
import PromoCodeForm from "@/components/admin/PromoCodeForm";
import StatusBadge from "@/components/admin/StatusBadge";
import ConfirmForm from "@/components/admin/ConfirmForm";
import { requireAdmin } from "@/lib/dal";

export default async function AdminPromosPage() {
  // Layouts aren't re-run on every client navigation, so each page checks for
  // itself (against the database, not just the login cookie).
  await requireAdmin();
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="text-xl font-semibold">Promo Codes</h1>
      <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
        Codes viewers can apply on the Plans page for a discount.
      </p>

      <PromoCodeForm />

      <div className="mt-6 overflow-x-auto rounded-[var(--admin-radius)] border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--admin-border)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Code
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Discount
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Redemptions
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-[var(--admin-text-secondary)]">
                Status
              </th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {promos.map((promo) => (
              <tr key={promo.id} className="hover:bg-[var(--admin-bg)]">
                <td className="px-4 py-2.5 font-medium">{promo.code}</td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {promo.discountPercent}%
                </td>
                <td className="px-4 py-2.5 text-[var(--admin-text-secondary)]">
                  {promo.redemptionCount}
                  {promo.maxRedemptions ? ` / ${promo.maxRedemptions}` : ""}
                </td>
                <td className="px-4 py-2.5">
                  {promo.active ? (
                    <StatusBadge label="Active" variant="solid" />
                  ) : (
                    <StatusBadge label="Inactive" variant="outline" />
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex justify-end gap-3 text-sm">
                    <ConfirmForm
                      action={togglePromoActive}
                      hiddenFields={{ promoId: promo.id }}
                      buttonLabel={promo.active ? "Deactivate" : "Activate"}
                      buttonClassName="text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                      confirmMessage={
                        promo.active
                          ? `Deactivate promo code "${promo.code}"? Viewers won't be able to apply it anymore.`
                          : `Activate promo code "${promo.code}"?`
                      }
                    />
                    <ConfirmForm
                      action={deletePromoCode}
                      hiddenFields={{ promoId: promo.id }}
                      buttonLabel="Delete"
                      buttonClassName="text-[var(--admin-text-secondary)] hover:text-[var(--admin-accent)]"
                      confirmMessage={`Delete promo code "${promo.code}"? This can't be undone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {promos.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--admin-text-secondary)]">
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
