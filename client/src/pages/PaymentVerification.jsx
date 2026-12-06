import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { apiRequest } from "../utils/api";

export default function PaymentVerification() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref");
  const [result, setResult] = useState(() => reference
    ? { status: "loading", message: "" }
    : {
        status: "failed",
        message: "We could not find a payment reference. Check your order history or contact support.",
      });

  useEffect(() => {
    let active = true;

    if (!reference) {
      return () => {
        active = false;
      };
    }

    apiRequest(`/orders/verify/${encodeURIComponent(reference)}`)
      .then(({ data }) => {
        if (!active) return;
        if (data.status === "success") {
          setResult({ status: "success", message: "Your payment has been confirmed." });
        } else {
          setResult({
            status: "pending",
            message: "Paystack has not confirmed this payment yet. Your order is saved and can be checked again shortly.",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setResult({
            status: "failed",
            message: error.message || "We could not verify your payment. Please check your order history or contact support.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [reference]);

  const isLoading = result.status === "loading";
  const isSuccessful = result.status === "success";

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-gray-50 px-4 py-16">
      <section className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        {isLoading ? (
          <Loader2 className="mx-auto mb-4 animate-spin text-[#D4AF37]" size={48} />
        ) : isSuccessful ? (
          <CheckCircle2 className="mx-auto mb-4 text-emerald-600" size={48} />
        ) : (
          <CircleAlert className="mx-auto mb-4 text-amber-600" size={48} />
        )}
        <h1 className="text-2xl font-bold text-[#011F5B]">
          {isLoading
            ? "Verifying your payment"
            : isSuccessful
              ? "Payment confirmed"
              : result.status === "pending"
                ? "Payment is still pending"
                : "Payment could not be verified"}
        </h1>
        <p role={isLoading ? undefined : "status"} className="mt-3 text-gray-600">
          {isLoading ? "Please wait while we confirm your transaction with Paystack." : result.message}
        </p>
        {!isLoading && (
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/orders" className="btn-primary justify-center">
              View Order History
            </Link>
            <Link to="/products" className="btn-outline justify-center">
              Continue Shopping
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
