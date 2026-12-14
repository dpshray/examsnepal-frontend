'use client';

import {CheckCircle, Clock} from "lucide-react"
import {Card, CardContent} from "@/components/ui/card"
import {Button} from "@/components/ui/button"
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import subscriptionService from "@/services/SubscriptionService";

// useSearchParams() requires a Suspense boundary above it, or Next bails
// this route out of prerendering entirely at build time (this only started
// failing the build once StoreProvider stopped swallowing SSR for every
// page - see that file's comment).
export default function PaymentSuccessPage() {
    return (
        <Suspense>
            <PaymentSuccessContent />
        </Suspense>
    );
}

function PaymentSuccessContent() {
    const searchParams = useSearchParams();
    const txnId = searchParams.get("TXNID");
    // eSewa payments are confirmed by the API before it redirects here. ConnectIPS
    // ones (TXNID) are not, so never claim success until the API says so.
    const [state, setState] = useState<"verifying" | "confirmed" | "pending">(txnId ? "verifying" : "confirmed");

    useEffect(() => {
        if (!txnId) return;

        setState("verifying");
        subscriptionService.transactionStatus(txnId)
            .then((res) => setState(res?.data?.status === "SUCCESS" ? "confirmed" : "pending"))
            .catch((err) => {
                console.error("Error confirming transaction", err);
                setState("pending");
            });
    }, [txnId]);

    const confirmed = state === "confirmed";

    return (
        <div className="h-screen bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md mx-auto shadow-xl rounded-2xl">
                <CardContent className="p-8 text-center space-y-6">
                    <div className="flex justify-center">
                        {confirmed ? (
                            <div className="relative">
                                <CheckCircle
                                    className="w-16 h-16 text-green-500 animate-bounce"
                                    aria-hidden="true"
                                />
                                <div className="absolute inset-0 w-16 h-16 bg-green-500/20 rounded-full animate-ping"/>
                            </div>
                        ) : (
                            <Clock className="w-16 h-16 text-orange-500" aria-hidden="true"/>
                        )}
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-gray-900">{confirmed ? "Thank You!" : "Confirming Payment"}</h1>
                        <p className="text-gray-600">
                            {state === "verifying" && "Verifying your payment…"}
                            {confirmed && "Your payment is confirmed and your subscription is active."}
                            {state === "pending" && `We could not confirm your payment yet. If you were charged, please don't pay again: we keep checking and will activate your subscription automatically. Transaction ID: ${txnId}`}
                        </p>
                    </div>

                    <Button asChild className="w-full bg-green-600 hover:bg-green-700 text-white">
                        <Link href="/student/dashboard">Go to Dashboard</Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}
