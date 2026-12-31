import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Heart,
  MapPin,
  Calendar,
  FileText,
  Inbox,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Droplet,
  ShieldCheck,
  CalendarDays,
  Edit3,
} from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/lib/auth-context";
import { GroupChip, PageHeader } from "@/components/redpint-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import api from "@/lib/api";

export const Route = createFileRoute("/donor/dashboard")({
  head: () => ({
    meta: [{ title: "Donor Dashboard — RedPint" }],
  }),
  component: () => (
    <RequireAuth allowedRoles={["donor"]}>
      <DonorDashboard />
    </RequireAuth>
  ),
});

function DonorDashboard() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editDate, setEditDate] = useState("");

  // Get freshest donor profile
  const { data: donor = profile, refetch: refetchProfile } = useQuery({
    queryKey: ["donor-me-profile"],
    queryFn: async () => {
      try {
        const res = await api.get("/donors/me/profile");
        return res.data.donor || profile;
      } catch {
        return profile;
      }
    },
    initialData: profile,
  });

  // Cooldown calculations (90-day standard whole blood safety cycle)
  const COOLDOWN_DAYS = 90;
  const lastDonationRaw = donor?.lastDonationDate;
  const lastDonationDate = lastDonationRaw ? new Date(lastDonationRaw) : null;
  const hasValidDate = lastDonationDate && !isNaN(lastDonationDate.getTime());

  let isEligible = true;
  let daysElapsed = 0;
  let daysRemaining = 0;
  let progressPercent = 100;
  let nextEligibleDate: Date | null = null;

  if (hasValidDate) {
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - lastDonationDate.getTime());
    daysElapsed = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (daysElapsed < COOLDOWN_DAYS) {
      isEligible = false;
      daysRemaining = COOLDOWN_DAYS - daysElapsed;
      progressPercent = Math.min(100, Math.max(0, Math.round((daysElapsed / COOLDOWN_DAYS) * 100)));
      nextEligibleDate = new Date(lastDonationDate.getTime() + COOLDOWN_DAYS * 24 * 60 * 60 * 1000);
    } else {
      isEligible = true;
      daysRemaining = 0;
      progressPercent = 100;
    }
  } else {
    isEligible = true;
    daysRemaining = 0;
    progressPercent = 100;
  }

  // Mutation to update or reset last donation date
  const updateDateMutation = useMutation({
    mutationFn: async (dateString: string | null) => {
      const res = await api.patch("/donors/me/profile", {
        lastDonationDate: dateString ? new Date(dateString).toISOString() : null,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["donor-me-profile"] });
      refetchProfile();
      toast.success("Donation date updated successfully!");
      setIsEditDialogOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to update donation date.");
    },
  });

  const handleOpenEdit = () => {
    if (hasValidDate) {
      const d = lastDonationDate.toISOString().split("T")[0];
      setEditDate(d);
    } else {
      setEditDate("");
    }
    setIsEditDialogOpen(true);
  };

  // Lives saved (from donation history)
  const { data: donations = [] } = useQuery({
    queryKey: ["my-donations"],
    queryFn: async () => {
      try {
        const res = await api.get("/donations");
        return res.data.donations || [];
      } catch {
        return [];
      }
    },
  });

  // Active matches
  const { data: matches = [] } = useQuery({
    queryKey: ["my-matches"],
    queryFn: async () => {
      try {
        const res = await api.get("/donors/me/matches");
        return res.data.matches || [];
      } catch {
        return [];
      }
    },
  });

  // Nearby hospitals
  const { data: hospitals = [] } = useQuery({
    queryKey: ["hospitals"],
    queryFn: async () => {
      try {
        const res = await api.get("/hospitals");
        return res.data.hospitals || [];
      } catch {
        return [];
      }
    },
  });

  // Upcoming drives
  const { data: drives = [] } = useQuery({
    queryKey: ["drives"],
    queryFn: async () => {
      try {
        const res = await api.get("/drives");
        return res.data.drives || [];
      } catch {
        return [];
      }
    },
  });

  const pendingMatches = matches.filter((m: any) => m.responseStatus === "pending");
  const livesSaved = donations.length * 3;

  return (
    <>
      <PageHeader
        eyebrow="Donor dashboard"
        title={`Welcome back, ${donor?.name || profile?.name || "Donor"}`}
        description="Your blood type can save lives. Here's your personalized overview."
      />

      <div className="mx-auto max-w-7xl px-5 py-10 space-y-8">
        {/* ======================================================== */}
        {/* DONATION ELIGIBILITY & COOLDOWN PROGRESS TRACKER          */}
        {/* ======================================================== */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-6 md:p-8 transition-all shadow-panel ${
            isEligible
              ? "border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-card"
              : "border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-card to-card"
          }`}
        >
          {/* Ambient Glow */}
          <div
            className={`pointer-events-none absolute -right-16 -top-16 size-72 rounded-full blur-3xl opacity-20 ${
              isEligible ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />

          <div className="relative z-10 flex flex-col gap-6">
            {/* Header row: Status badges & actions */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase border shadow-sm ${
                      isEligible
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full animate-pulse ${
                        isEligible ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    {isEligible ? "Eligible to Donate" : "Cooldown Period Active"}
                  </span>

                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <ShieldCheck className="size-3.5 text-primary" /> 90-Day Safety Interval
                  </span>
                </div>

                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                  {isEligible ? (
                    <span className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-8 inline shrink-0" />
                      You can donate blood today!
                    </span>
                  ) : (
                    <span className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
                      <Clock className="size-8 inline shrink-0" />
                      Eligible to donate in {daysRemaining} day{daysRemaining === 1 ? "" : "s"}
                    </span>
                  )}
                </h2>

                <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
                  {isEligible
                    ? hasValidDate
                      ? `Your 90-day cooldown period is complete (last donated ${daysElapsed} days ago). Your hemoglobin and red cells are fully replenished and ready.`
                      : "You have no donation on record within the last 90 days. You are in optimal condition to donate and save lives."
                    : `You gave blood on ${lastDonationDate?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. To ensure donor health and safety, whole blood donations require a 90-day interval. You will be eligible on ${nextEligibleDate?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.`
                  }
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenEdit}
                  className="gap-1.5 text-xs border-border/80 hover:border-primary/50"
                >
                  <Edit3 className="size-3.5" />
                  Update Date
                </Button>

                {isEligible ? (
                  <Button asChild size="sm" className="gradient-pint text-primary-foreground gap-1.5 shadow-sm">
                    <Link to="/drives">
                      <Sparkles className="size-3.5" />
                      Find Blood Drives
                    </Link>
                  </Button>
                ) : (
                  <Button asChild variant="secondary" size="sm" className="gap-1.5">
                    <Link to="/matches">
                      <Inbox className="size-3.5" />
                      View Requests
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {/* ==================== LOADING / PROGRESS BAR ==================== */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Droplet className="size-3.5 text-primary" />
                  Eligibility Cycle Progress
                </span>
                <span
                  className={`tabular-nums font-mono text-sm font-bold ${
                    isEligible
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {progressPercent}% Complete {isEligible ? "(100%)" : `(${daysElapsed} / 90 days)`}
                </span>
              </div>

              {/* Outer Bar Track */}
              <div className="relative h-4 w-full overflow-hidden rounded-full bg-muted/80 p-0.5 border border-border shadow-inner">
                {/* Animated Filled Progress Bar */}
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-out shadow-sm relative overflow-hidden ${
                    isEligible
                      ? "bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400"
                      : "bg-gradient-to-r from-primary via-rose-500 to-amber-500"
                  }`}
                  style={{ width: `${progressPercent}%` }}
                >
                  {/* Micro shimmer wave */}
                  <div className="absolute inset-0 bg-white/20 -skew-x-12 animate-pulse w-full" />
                </div>
              </div>

              {/* Timeline labels underneath the bar */}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                <span>
                  {hasValidDate
                    ? `Last donated: ${lastDonationDate?.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                    : "No previous donation recorded"}
                </span>
                <span className="hidden sm:inline text-xs font-medium">
                  {isEligible ? "Ready for blood donation" : `${daysRemaining} days remaining in cooldown`}
                </span>
                <span>
                  {isEligible
                    ? "Available: Now"
                    : `Eligible: ${nextEligibleDate?.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* STATS CARDS                                              */}
        {/* ======================================================== */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Lives Saved */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-panel">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-sm bg-primary/10 text-primary">
                <Heart className="size-5" />
              </span>
              <div>
                <p className="label-eyebrow">Lives saved</p>
                <p className="font-display text-3xl font-extrabold tabular-nums">{livesSaved}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Based on {donations.length} donation{donations.length !== 1 ? "s" : ""} × 3 patients per unit
            </p>
          </div>

          {/* Blood Group */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-panel">
            <p className="label-eyebrow">Your blood group</p>
            <div className="mt-3 flex items-center gap-3">
              <GroupChip group={donor?.bloodGroup || profile?.bloodGroup || "O+"} size="lg" />
              <div>
                <p className="text-sm font-semibold">{donor?.bloodGroup || profile?.bloodGroup || "O+"}</p>
                <p className="text-xs text-muted-foreground">
                  {donor?.verified || profile?.verified ? "Verified" : "Pending verification"}
                </p>
              </div>
            </div>
          </div>

          {/* Pending Matches */}
          <Link to="/matches" className="rounded-lg border border-border bg-card p-6 shadow-panel transition-colors hover:border-primary/40">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-sm bg-primary/10 text-primary">
                <Inbox className="size-5" />
              </span>
              <div>
                <p className="label-eyebrow">Pending matches</p>
                <p className="font-display text-3xl font-extrabold tabular-nums">{pendingMatches.length}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-primary font-medium inline-flex items-center gap-1">
              View inbox <ArrowRight className="size-3" />
            </p>
          </Link>

          {/* Documents */}
          <Link to="/donor/documents" className="rounded-lg border border-border bg-card p-6 shadow-panel transition-colors hover:border-primary/40">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-sm bg-primary/10 text-primary">
                <FileText className="size-5" />
              </span>
              <div>
                <p className="label-eyebrow">Documents</p>
                <p className="text-sm font-semibold mt-1">
                  {donor?.documentUrl ||
                  profile?.documentUrl ||
                  (typeof window !== "undefined" &&
                    localStorage.getItem(
                      `redpint_temp_doc_${profile?.email || profile?._id || "donor"}`
                    ))
                    ? "Uploaded"
                    : "None uploaded"}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-primary font-medium inline-flex items-center gap-1">
              Manage docs <ArrowRight className="size-3" />
            </p>
          </Link>
        </div>

        {/* Nearby Hospitals */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Nearby hospitals</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/donor/hospitals">
                View all <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {hospitals.slice(0, 3).map((h: any) => (
              <div key={h._id} className="rounded-lg border border-border bg-card p-5 shadow-panel">
                <p className="font-semibold">{h.name}</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="size-3" /> {h.address}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{h.contactNumber}</p>
              </div>
            ))}
            {hospitals.length === 0 && (
              <p className="text-sm text-muted-foreground col-span-3">No hospitals found in the network.</p>
            )}
          </div>
        </div>

        {/* Upcoming Drives */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Upcoming drives</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/drives">
                View all <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {drives.slice(0, 3).map((d: any) => {
              const dateObj = new Date(d.date);
              return (
                <div key={d._id} className="rounded-lg border border-border bg-card p-5 shadow-panel">
                  <div className="flex items-center gap-3">
                    <div className="rounded-sm gradient-pint px-3 py-2 text-center text-primary-foreground">
                      <p className="font-display text-lg font-extrabold leading-none">{dateObj.getDate()}</p>
                      <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest">
                        {dateObj.toLocaleString("en-US", { month: "short" })}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold">{d.description || "Community Drive"}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="size-3" /> {dateObj.toLocaleString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            {drives.length === 0 && (
              <p className="text-sm text-muted-foreground col-span-3">No upcoming drives scheduled.</p>
            )}
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* DIALOG: UPDATE LAST DONATION DATE                        */}
      {/* ======================================================== */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-primary" />
              Update Last Blood Donation Date
            </DialogTitle>
            <DialogDescription>
              Set or adjust the date when you last gave blood to keep your 90-day cooldown progress bar accurate.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="donation-date">Date of Last Donation</Label>
              <Input
                id="donation-date"
                type="date"
                value={editDate}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setEditDate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty or click &quot;Clear Date&quot; if you haven&apos;t donated recently or want to be marked as fully eligible immediately.
              </p>
            </div>
          </div>

          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditDate("");
                updateDateMutation.mutate(null);
              }}
              disabled={updateDateMutation.isPending}
            >
              Clear Date (Eligible)
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="gradient-pint text-primary-foreground"
                disabled={updateDateMutation.isPending}
                onClick={() => updateDateMutation.mutate(editDate || null)}
              >
                {updateDateMutation.isPending ? "Saving..." : "Save Date"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
