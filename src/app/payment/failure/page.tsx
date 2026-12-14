"use client"

import { CheckCircle, Clock, XCircle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import subscriptionService from "@/services/SubscriptionService"

// useSearchParams() requires a Suspense boundary above it, or Next bails
// this route out of prerendering entirely at build time (this only started
// failing the build once StoreProvider stopped swallowing SSR for every
// page - see that file's comment).
export default function PaymentFailurePage() {
    return (
        <Suspense>
            <PaymentFailureContent />
        </Suspense>
    );
}

function PaymentFailureContent() {
    const searchParams = useSearchParams();
    const txnId = searchParams.get("TXNID");
    const transactionId = txnId ?? searchParams.get("transaction_uuid");
    // The API sends reason=pending when eSewa took the payment but could not confirm it yet.
    const pending = searchParams.get("reason") === "pending";
    const [loading, setLoading] = useState(false);
    const [confirmed, setConfirmed] = useState(false);

    useEffect(() => {
        if (!txnId) return;

        setLoading(true);
        subscriptionService.transactionStatus(txnId)
            .then((res) => setConfirmed(res?.data?.status === "SUCCESS"))
            .catch((err) => console.error("Error confirming transaction", err))
            .finally(() => setLoading(false));
    }, [txnId]);


    if (confirmed || pending) {
        const Icon = confirmed ? CheckCircle : Clock;
        return (
            <div className="h-screen bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center p-4">
                <Card className="w-full max-w-md mx-auto shadow-xl rounded-2xl">
                    <CardContent className="p-8 text-center space-y-6">
                        <Icon
                            className={`w-16 h-16 mx-auto ${confirmed ? "text-green-500" : "text-orange-500"}`}
                            aria-hidden="true"
                        />
                        <div className="space-y-2">
                            <h1 className="text-3xl font-bold text-gray-900">
                                {confirmed ? "Payment Confirmed" : "Confirming Payment"}
                            </h1>
                            <p className="text-gray-600">
                                {confirmed
                                    ? "Your payment is confirmed and your subscription is active."
                                    : `We could not confirm your payment yet. If you were charged, please don't pay again: we keep checking and will activate your subscription automatically. Transaction ID: ${transactionId}`}
                            </p>
                        </div>
                        <Button asChild className="w-full bg-green-600 hover:bg-green-700 text-white">
                            <Link href="/student/dashboard">Go to Dashboard</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md mx-auto shadow-xl rounded-2xl">
                <CardContent className="p-8 text-center space-y-6">
                    <div className="flex justify-center">
                        <div className="relative">
                            <XCircle
                                className="w-16 h-16 text-red-500 animate-bounce"
                                aria-hidden="true"
                            />
                            <div className="absolute inset-0 w-16 h-16 bg-red-500/20 rounded-full animate-ping" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-gray-900">Payment Failed</h1>
                        <p className="text-gray-600">
                            {loading ? "Verifying payment status…" : "Oops! Something went wrong while processing your payment. Please try again."}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2">
                        <Button asChild className="w-full bg-red-600 hover:bg-red-700 text-white">
                            <Link href="/student/subscription">Try Again</Link>
                        </Button>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/student/dashboard">Go to Dashboard</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
