"use client";
import Image from "next/image";

import {
  ArrowUp,
  BadgeCheck,
  CircleChevronDown,
  Eye,
  MessageSquare,
  MoveRight,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { onlineTest } from "../../../public/assest";
import { Button } from "@/components/ui/button";
import { section } from "framer-motion/m";
import { useEffect, useState, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteModal } from "@/components/modal/DeleteModal";
import EditModal, { EditQuestionPayload } from "@/components/modal/EditModal";
import { useRouter } from "next/navigation";
import { Input } from "../ui/input";
import subscriptionService from "@/services/SubscriptionService";

interface FeaturedCardProps {
  imageSrc?: string;
  icon?: ReactNode;
  title: string;
  description: string;
  linkHref?: string;
  linkText?: string;
}
import { toast } from "sonner";
import {
  useConnectIpsTransaction,
  useEsewaTransaction,
  useGetPaymentSettings,
} from "@/hooks/use-subscription";
import { redirectToEsewa } from "@/lib/redirectToEsewa";
import { redirectToConnectIPS } from "@/lib/connectIps";
import ReportModal from "../modal/ReportModal";
import { useBlockUser } from "@/hooks/use-forum";
import McqPoll, { ForumMcqOption } from "../dashboard/McqPoll";

export const FeaturedCard = ({
  imageSrc,
  icon,
  title,
  description,
  linkHref,
  linkText,
}: FeaturedCardProps) => {
  return (
    <div className="flex h-full max-w-xs flex-col items-center justify-between rounded-xl border border-gray-200 bg-white p-6 text-center transition hover:border-green-300 hover:shadow-md">
      <div className="flex flex-col items-center">
        {icon && (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
            {icon}
          </div>
        )}
        {!icon && imageSrc && (
          <Image
            src={imageSrc || "placeholder.png"}
            alt={title}
            className="w-28 h-28 object-contain"
            width={112}
            height={112}
          />
        )}

        <h2 className="text-lg font-bold text-gray-900 mt-4">{title}</h2>

        <p className="text-sm text-pretty text-gray-600 mt-2">{description}</p>
      </div>

      {linkHref && linkText && (
        <Link
          href={linkHref}
          className="text-green-600 font-medium mt-4 flex items-center gap-1 hover:underline"
        >
          {linkText} <MoveRight size={18} />
        </Link>
      )}
    </div>
  );
};

type PricingCardProps = {
  subscription?: Array<{
    subscription_type_id: number;
    duration: number;
    price: string;
  }> | null;
  loading?: boolean;
};

function PricingCardSkeleton() {
  return (
    <div className="flex flex-col justify-between rounded-3xl p-6 sm:p-8 xl:p-10 border border-slate-300 shadow-lg bg-white w-full">
      <div>
        <div className="flex items-center justify-between gap-x-4">
          <Skeleton className="h-6 w-24 rounded-md" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>

        <div className="mt-6 flex items-baseline gap-x-1">
          <Skeleton className="h-10 w-24 rounded-md" />
          <Skeleton className="h-6 w-10 rounded-md" />
        </div>
      </div>

      <Skeleton className="mt-8 h-10 w-full rounded-lg" />
    </div>
  );
}

export const PricingCard = ({ subscription, loading }: PricingCardProps) => {
  const [billingType, setBillingType] = useState<"monthly" | "yearly">(
    "monthly",
  );
  const [promoCodes, setPromoCodes] = useState<Record<number, string>>({});
  const [activePromoId, setActivePromoId] = useState<number | null>(null);

  const [promoApplyingId, setPromoApplyingId] = useState<number | null>(null);
  const [promoData, setPromoData] = useState<Record<number, any>>({});

  const [purchasingId, setPurchasingId] = useState<number | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<
    Record<number, "connectips" | "esewa">
  >({});
  const getPaymentMethod = (id: number) => paymentMethod[id] || "esewa";

  const { data: paymentSettings } = useGetPaymentSettings();
  const settings = paymentSettings?.data ?? [];
  const isMethodEnabled = (name: string) =>
    settings.some(
      (s: { name: string; status: boolean }) =>
        s.name.toLowerCase() === name.toLowerCase() && s.status,
    );
  const connectIpsEnabled = isMethodEnabled("connectips");
  const esewaEnabled = isMethodEnabled("esewa");
  const anyMethodEnabled = esewaEnabled || connectIpsEnabled;

  const esewaMutation = useEsewaTransaction();
  const connectIpsMutation = useConnectIpsTransaction();

  const handleConfirmPurchase = (
    subscription_type_id: number,
    promo_code: string,
  ) => {
    const method = getPaymentMethod(subscription_type_id);
    setPurchasingId(subscription_type_id);

    if (method === "connectips") {
      connectIpsMutation.mutate(
        { subscription_type_id, promo_code },
        {
          onSuccess: (response: any) => {
            if (response?.status && response?.data) {
              redirectToConnectIPS(response.data);
            } else {
              toast.error("Failed to generate transaction.");
            }
          },
          onSettled: () => setPurchasingId(null),
        },
      );
    } else {
      esewaMutation.mutate(
        { subscription_type_id, promo_code },
        {
          onSuccess: (response) => {
            if (response?.status && response?.data) {
              redirectToEsewa(response.data.payment_url, response.data.payload);
            } else {
              toast.error("Failed to generate transaction.");
            }
          },
          onSettled: () => setPurchasingId(null),
        },
      );
    }
  };

  const monthlyPlans = subscription?.filter((plan) => plan.duration <= 6) || [];
  const yearlyPlans = subscription?.filter((plan) => plan.duration > 6) || [];

  const plans = billingType === "monthly" ? monthlyPlans : yearlyPlans;
  const isLoading = loading;
  const isLoggedOut = !loading && subscription === null;

  return (
    <section className="flex flex-col items-center mt-8">
      {/* Toggle Buttons */}
      <div
        className="flex overflow-hidden font-light border border-gray-300 rounded-md"
        role="group"
        aria-label="Billing cycle"
      >
        <Button
          type="button"
          aria-pressed={billingType === "monthly"}
          onClick={() => setBillingType("monthly")}
          className={`px-4 py-2 transition text-primary focus:outline-none ${
            billingType === "monthly"
              ? "bg-green-600 hover:bg-green-700 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          Monthly
        </Button>
        <Button
          type="button"
          aria-pressed={billingType === "yearly"}
          onClick={() => setBillingType("yearly")}
          className={`px-4 py-2 transition text-primary focus:outline-none ${
            billingType === "yearly"
              ? "bg-green-600 hover:bg-green-700 text-white"
              : "bg-white hover:bg-gray-100"
          }`}
        >
          Yearly
        </Button>
      </div>

      <div className="flex items-center justify-center gap-8 mt-4 flex-wrap">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-wrap">
              <PricingCardSkeleton />
            </div>
          ))}

        {!isLoading && isLoggedOut && (
          <div className="flex flex-col items-center justify-center w-full max-w-md p-8 rounded-3xl bg-white border border-gray-300 shadow-lg text-center">
            <h3 className="text-xl font-semibold mb-4">Login to View Plans</h3>
            <p className="text-gray-600 mb-6">
              To see available subscription plans and pricing, please log in to
              your account.
            </p>
            <Link
              href="/login"
              className="inline-block bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-lg transition"
            >
              Login
            </Link>
          </div>
        )}

        {!isLoading &&
          !isLoggedOut &&
          plans.map((plan) => {
            const promo = promoData[plan.subscription_type_id];
            const discountedPrice = promo
              ? (
                  Number(plan.price) -
                  (Number(plan.price) * Number(promo.discount_percent)) / 100
                ).toFixed(2)
              : null;

            return (
              <div
                key={plan.subscription_type_id}
                className="w-full flex flex-col justify-between rounded-3xl p-6 sm:p-8 xl:p-10 text-primary border border-slate-300 shadow-lg bg-white max-w-sm"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-center justify-between gap-x-4">
                    <h3 className="text-lg font-semibold">
                      {plan.duration} {plan.duration > 1 ? "Months" : "Month"}
                    </h3>
                    <p className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      ✨ Active
                    </p>
                  </div>

                  {/* Pricing */}
                  <p className="mt-6 flex items-baseline gap-x-1">
                    {discountedPrice ? (
                      <>
                        <span className="text-4xl font-bold tracking-tight text-green-700">
                          ₹{discountedPrice}
                        </span>
                        <span className="text-sm font-semibold text-slate-600 tracking-wide">
                          / {plan.duration}m
                        </span>
                        <span className="ml-2 line-through text-slate-400">
                          ₹{plan.price}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-5xl font-bold tracking-tight">
                          ₹{plan.price}
                        </span>
                        <span className="text-sm font-semibold text-slate-600 tracking-wide">
                          / {plan.duration}m
                        </span>
                      </>
                    )}
                  </p>

                  {promo?.detail && (
                    <p className="mt-2 text-xs text-green-600">
                      {promo.detail} ({promo.discount_percent}% off)
                    </p>
                  )}

                  {activePromoId === plan.subscription_type_id && (
                    <div className="mt-4 space-y-3">
                      <Input
                        type="text"
                        placeholder="Promo Code"
                        value={promoCodes[plan.subscription_type_id] || ""}
                        onChange={(e) =>
                          setPromoCodes((prev) => ({
                            ...prev,
                            [plan.subscription_type_id]: e.target.value,
                          }))
                        }
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />

                      <Button
                        type="button"
                        variant="outline"
                        className="block w-full rounded-lg bg-green-600 px-4 py-2 text-center text-sm font-semibold text-white hover:text-white transition hover:bg-green-700"
                        disabled={promoApplyingId === plan.subscription_type_id}
                        onClick={async () => {
                          setPromoApplyingId(plan.subscription_type_id);
                          try {
                            const res =
                              await subscriptionService.verifySubscription({
                                subscription_type_id: plan.subscription_type_id,
                                promo_code:
                                  promoCodes[plan.subscription_type_id] || "",
                              });
                            if (res?.status) {
                              setPromoData((prev) => ({
                                ...prev,
                                [plan.subscription_type_id]: res.data,
                              }));
                              toast.success("Promo code applied!");
                            } else {
                              setPromoData((prev) => ({
                                ...prev,
                                [plan.subscription_type_id]: null,
                              }));
                              toast.error(res?.message || "Invalid promo code");
                            }
                          } catch (err) {
                            setPromoData((prev) => ({
                              ...prev,
                              [plan.subscription_type_id]: null,
                            }));
                            toast.error("Invalid promo code");
                          } finally {
                            setPromoApplyingId(null);
                          }
                        }}
                      >
                        {promoApplyingId === plan.subscription_type_id
                          ? "Applying..."
                          : "Apply Coupon"}
                      </Button>

                      <div className="flex gap-2">
                        {esewaEnabled && (
                          <Button
                            type="button"
                            variant={"outline"}
                            aria-pressed={
                              getPaymentMethod(plan.subscription_type_id) ===
                              "esewa"
                            }
                            onClick={() =>
                              setPaymentMethod((prev) => ({
                                ...prev,
                                [plan.subscription_type_id]: "esewa",
                              }))
                            }
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md border text-sm font-medium transition ${
                              getPaymentMethod(plan.subscription_type_id) ===
                              "esewa"
                                ? "border-green-600 bg-green-50 text-green-700"
                                : "border-gray-300 text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            <Image
                              src="/images/esewa.png"
                              alt="eSewa logo"
                              width={30}
                              height={30}
                              className="object-contain"
                            />
                            <span>eSewa</span>
                          </Button>
                        )}

                        {connectIpsEnabled && (
                          <Button
                            type="button"
                            variant={"outline"}
                            aria-pressed={
                              getPaymentMethod(plan.subscription_type_id) ===
                              "connectips"
                            }
                            onClick={() =>
                              setPaymentMethod((prev) => ({
                                ...prev,
                                [plan.subscription_type_id]: "connectips",
                              }))
                            }
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md border text-sm font-medium transition ${
                              getPaymentMethod(plan.subscription_type_id) ===
                              "connectips"
                                ? "border-green-600 bg-green-50 text-green-700"
                                : "border-gray-300 text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            <Image
                              src="/images/connectips.png"
                              alt="ConnectIPS logo"
                              width={30}
                              height={30}
                              className="object-contain"
                            />
                            <span>ConnectIPS</span>
                          </Button>
                        )}

                        {!anyMethodEnabled && (
                          <p className="text-xs text-gray-500">
                            No payment methods are currently available. Please
                            contact support.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                {/* <Link
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (activePromoId === plan.subscription_type_id) {
                      onAddSubscription?.(
                        plan.subscription_type_id,
                        promoCodes[plan.subscription_type_id] || "",
                      );
                    } else {
                      setActivePromoId(plan.subscription_type_id);
                    }
                  }}
                  className="mt-4 block w-full rounded-lg bg-green-600 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  {promoLoadingId === plan.subscription_type_id
                    ? "Loading..."
                    : activePromoId === plan.subscription_type_id
                      ? "Confirm Purchase"
                      : "Buy Plan"}
                </Link> */}
                <Link
                  href="#"
                  aria-disabled={
                    activePromoId === plan.subscription_type_id &&
                    !anyMethodEnabled
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    if (activePromoId === plan.subscription_type_id) {
                      if (!anyMethodEnabled) {
                        toast.error(
                          "No payment methods are currently available.",
                        );
                        return;
                      }
                      handleConfirmPurchase(
                        plan.subscription_type_id,
                        promoCodes[plan.subscription_type_id] || "",
                      );
                    } else {
                      setActivePromoId(plan.subscription_type_id);
                    }
                  }}
                  className={`mt-4 block w-full rounded-lg px-4 py-2 text-center text-sm font-semibold text-white transition ${
                    activePromoId === plan.subscription_type_id &&
                    !anyMethodEnabled
                      ? "bg-gray-400 cursor-not-allowed pointer-events-none"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {purchasingId === plan.subscription_type_id
                    ? "Loading..."
                    : activePromoId === plan.subscription_type_id
                      ? !anyMethodEnabled
                        ? "Unavailable"
                        : "Confirm Purchase"
                      : "Buy Plan"}
                </Link>
                {/* CTA Button */}
                {/* <Link
                  href="/contact-us"
                  className="mt-4 block w-full rounded-lg bg-green-600 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  Contact Admin to Buy Plan
                </Link> */}
              </div>
            );
          })}
      </div>
    </section>
  );
};

export function AnalyticsCard({
  title,
  total,
  percentage,
}: {
  title: string;
  total: number;
  percentage: number;
}) {
  return (
    <div className="p-2  px-4 flex flex-col justify-between gap-4 h-auto rounded-xl shadow-sm border-white">
      <h4 className="text-muted-foreground font-medium font-poppins text-sm ">
        Total {title} test
      </h4>
      <div className={"flex-1 flex items-center justify-between text-sm"}>
        <p className=" font-bold text-xs text-black/80 ">{total}</p>
        <span className="text-green-700 inline-flex text-xs items-center ml-2">
          +{percentage}% <ArrowUp className="h-4 w-4 ml-1" />
        </span>
      </div>
    </div>
  );
}

interface RepliesCardProps {
  name: string;
  question: string;
  replies: number;
  studentId?: number;
  isAdminPost?: boolean;
  onDeleteAction: (id: number) => void;
  onEditAction: (
    id: number,
    payload: EditQuestionPayload,
  ) => Promise<boolean | void> | void;
  replyId: number;
  isSolved?: boolean;
  createdAt: string;
  viewCount: number;
  onBlockAction?: () => void;
  mcqs?: ForumMcqOption[];
  onMcqAnswered: () => Promise<void> | void;
}

export function RepliesCard({
  name,
  question,
  replies,
  studentId,
  replyId,
  onDeleteAction,
  onEditAction,
  createdAt,
  viewCount,
  isSolved,
  onBlockAction,
  isAdminPost,
  mcqs,
  onMcqAnswered,
}: RepliesCardProps) {
  const [loggedInId, setLoggedInId] = useState<number | null>(null);

  useEffect(() => {
    const storedId = localStorage.getItem("_id");
    if (storedId) {
      setLoggedInId(Number(storedId));
    }
  }, []);

  const isOwner = loggedInId === studentId;
  const router = useRouter();

  const { mutate: blockUser } = useBlockUser();
  const handleBlockUser = () => {
    if (!studentId) return;
    blockUser(studentId, {
      onSuccess: () => onBlockAction?.(),
    });
  };

  return (
    <div className="w-full">
      <div className="relative flex flex-col gap-2 p-4 rounded-xl shadow-sm overflow-hidden bg-white">
        <Image
          src={"/images/1.svg"}
          alt={" image"}
          width={100}
          height={100}
          className={" absolute top-0 left-0 w-10 h-10"}
        />
        <Image
          src={"/images/1.svg"}
          alt={" image"}
          width={100}
          height={100}
          className={" absolute bottom-0 right-0 rotate-180 w-10 h-10"}
        />

        {/* Header Section */}
        <div className="flex justify-between items-center gap-2">
          <div className="w-full flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-lg font-semibold font-poppins text-black wrap-break-word">
              {isAdminPost ? "ExamsNepal" : name}
              {isAdminPost && (
                <BadgeCheck
                  className="h-5 w-5 text-green-600"
                  aria-label="Official"
                />
              )}
            </h3>
            <span>{createdAt}</span>
          </div>
          {!isAdminPost && isOwner && (
            <div className="flex">
              <EditModal
                id={replyId}
                question={question}
                mcqs={mcqs}
                onEditAction={onEditAction}
                onOptionDeleted={onMcqAnswered}
              />
              <DeleteModal onConfirm={() => onDeleteAction(replyId)} />
            </div>
          )}
          {!isAdminPost && loggedInId !== null && !isOwner && (
            <div className="flex">
              <ReportModal forumQuestionId={replyId} />
              <DeleteModal
                title="Block this user?"
                description={`You won't see replies or questions from ${name} anymore. You can unblock them later from settings.`}
                icon={
                  <UserX className="w-5 h-5 text-red-600 dark:text-red-200" />
                }
                triggerIcon={<UserX className="w-4 h-4" />}
                confirmLabel="Block"
                triggerClassName="text-gray-500 hover:text-red-600"
                onConfirm={handleBlockUser}
              />
            </div>
          )}
        </div>

        {/* Question */}
        <p className="text-base text-gray-700 font-poppins leading-snug whitespace-pre-wrap">
          {question}
        </p>

        {mcqs && mcqs.length > 0 && (
          <McqPoll
            questionId={replyId}
            mcqs={mcqs}
            onAnswered={onMcqAnswered}
          />
        )}

        {/* Reply Button */}
        <div className="flex justify-start items-center">
          <Eye className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-500 ml-1 mr-4">
            {viewCount} views
          </span>
          <Button
            size="sm"
            variant="link"
            onClick={() => router.push(`/student/dashboard/${replyId}`)}
          >
            <MessageSquare className="mr-1 h-4 w-4" /> {replies} replies
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function RepliesCardSkeleton() {
  return (
    <div className="w-full flex-1">
      <div className="relative flex flex-col gap-2 p-4 rounded-xl shadow-sm overflow-hidden border border-gray-200 bg-white">
        {/* Corner images placeholder */}
        <Skeleton className="absolute top-0 left-0 w-10 h-10" />
        <Skeleton className="absolute bottom-0 right-0 w-10 h-10 rotate-180" />

        {/* Header */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-1/3 rounded-md" />
          <div className="flex gap-2">
            <Button size="icon" variant="ghost" disabled>
              <Skeleton className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" disabled>
              <Skeleton className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Question content */}
        <div className="flex flex-col gap-2 mt-2">
          <Skeleton className="h-4 w-full rounded-md" />
          <Skeleton className="h-4 w-3/4 rounded-md" />

          {/* Replies */}
          <div className="flex items-center gap-2 mt-2">
            <Skeleton className="w-4 h-4" />
            <Skeleton className="h-3 w-10 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}
