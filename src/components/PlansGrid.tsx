"use client";

import { useState, useTransition } from "react";
import { subscribe, validatePromoCode } from "@/app/actions/subscription";
import { ANNUAL_DISCOUNT, annualMonthlyEquivalent, type Plan } from "@/lib/plans";

// returnTo: the title page to go back to after choosing (already checked by
// the server page with safeReturnPath, and checked again by subscribe()).
export default function PlansGrid({ plans, returnTo }: { plans: Plan[]; returnTo?: string | null }) {
  const [annual, setAnnual] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discountPercent: number } | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function applyPromo() {
    startTransition(async () => {
      const result = await validatePromoCode(promoInput);
      if (result.valid) {
        setPromo({ code: result.code, discountPercent: result.discountPercent });
        setPromoMessage(`Applied ${result.code}: -${result.discountPercent}%`);
      } else {
        setPromo(null);
        setPromoMessage(result.message);
      }
    });
  }

  return (
    <div>
      <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-border bg-surface p-1">
        <button
          onClick={() => setAnnual(false)}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            !annual ? "cv-gradient-bg text-black" : "text-muted"
          }`}
        >
          Monthly
        </button>
        <button
          onClick={() => setAnnual(true)}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
            annual ? "cv-gradient-bg text-black" : "text-muted"
          }`}
        >
          Annual · Save {Math.round(ANNUAL_DISCOUNT * 100)}%
        </button>
      </div>

      <div className="mx-auto mt-6 flex max-w-sm items-start gap-2">
        <div className="flex-1">
          <input
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value)}
            placeholder="Have a promo code?"
            className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm uppercase outline-none focus:border-accent"
          />
          {promoMessage && (
            <p className={`mt-1 text-xs ${promo ? "text-accent" : "text-muted"}`}>
              {promoMessage}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={applyPromo}
          disabled={pending || !promoInput.trim()}
          className="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:border-accent disabled:opacity-60"
        >
          Apply
        </button>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const basePrice = annual ? annualMonthlyEquivalent(plan.monthlyPrice) : plan.monthlyPrice;
          const price = promo ? basePrice * (1 - promo.discountPercent / 100) : basePrice;

          return (
            <div
              key={plan.id}
              className="flex flex-col rounded-lg border border-border bg-surface p-8 text-left"
            >
              <h2 className="text-xl font-semibold">{plan.name}</h2>
              <p className="mt-2 text-3xl font-bold">
                ${price.toFixed(2)}
                <span className="text-sm font-normal text-muted">/mo</span>
              </p>
              {promo && (
                <p className="text-xs text-muted line-through">${basePrice.toFixed(2)}/mo</p>
              )}
              {annual && (
                <p className="mt-1 text-xs text-muted">Billed annually</p>
              )}
              <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm text-muted">
                <li>Video quality: {plan.quality}</li>
                <li>Watch on: {plan.devices}</li>
                <li>Audio: {plan.audio}</li>
                {plan.badge && (
                  <li className="cv-gradient-text font-semibold">{plan.badge}</li>
                )}
              </ul>
              <form action={subscribe}>
                <input type="hidden" name="plan" value={plan.id} />
                <input type="hidden" name="cycle" value={annual ? "ANNUAL" : "MONTHLY"} />
                <input type="hidden" name="promoCode" value={promo?.code ?? ""} />
                {returnTo && <input type="hidden" name="next" value={returnTo} />}
                <button
                  type="submit"
                  className="cv-gradient-bg mt-8 w-full rounded-md py-3 text-sm font-semibold text-black"
                >
                  Choose {plan.name}
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </div>
  );
}
