"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import { buildSchedulePayload } from "@/handlers/campaignHandlers";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { SPEED_PROFILES, TIMEZONES, WEEK_DAYS } from "@/utils/campaignconstants";

export default function CampaignSchedulingStep() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { data: campaign, isLoading } = useCampaign(campaignId);

    if (campaignId && isLoading && !campaign) {
        return (
            <div className="space-y-5">
                <CampaignStepper currentStep={6} campaignId={campaignId} />
                <FormCardSkeleton />
            </div>
        );
    }

    return (
        <CampaignSchedulingForm
            key={campaign?._id || campaignId || "new"}
            campaignId={campaignId}
            schedule={campaign?.schedule}
        />
    );
}

function CampaignSchedulingForm({ campaignId, schedule: s }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [mode, setMode] = useState(s?.mode || "instant");
    const [speedProfile, setSpeedProfile] = useState(s?.speedProfile || "standard");
    const [maxDailyEmails, setMaxDailyEmails] = useState(s?.maxDailyEmails || 40);
    const [minDelayMin, setMinDelayMin] = useState(
        s ? Math.max(1, Math.round((s.sendGapMinMs || 180000) / 60000)) : 3
    );
    const [maxDelayMin, setMaxDelayMin] = useState(
        s ? Math.max(1, Math.round((s.sendGapMaxMs || 360000) / 60000)) : 6
    );
    const [timezone, setTimezone] = useState(s?.timezone || "Asia/Kolkata");
    const [startDate, setStartDate] = useState(s?.startDate ? s.startDate.slice(0, 10) : "");
    const [endDate, setEndDate] = useState(s?.endDate ? s.endDate.slice(0, 10) : "");
    const [startTime, setStartTime] = useState(s?.startTime || "09:00");
    const [endTime, setEndTime] = useState(s?.endTime || "18:00");
    const [sendDays, setSendDays] = useState(
        s?.sendDays?.length ? s.sendDays : WEEK_DAYS.map((d) => d.value)
    );

    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = updateCampaignMutation.isPending;

    const applyProfile = (key) => {
        const p = SPEED_PROFILES[key];
        setSpeedProfile(key);
        setMaxDailyEmails(p.maxDailyEmails);
        setMinDelayMin(p.minDelayMin);
        setMaxDelayMin(p.maxDelayMin);
    };

    const toggleDay = (day) => {
        setSendDays((prev) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    };

    const saveSchedule = async (targetPath) => {
        if (!campaignId) return;
        try {
            await updateCampaignMutation.mutateAsync(
                buildSchedulePayload({
                    mode,
                    speedProfile,
                    timezone,
                    startDate,
                    endDate,
                    startTime,
                    endTime,
                    sendDays,
                    minDelayMin,
                    maxDelayMin,
                    maxDailyEmails
                })
            );
            showToast("Schedule saved", "success");
            if (targetPath) {
                router.push(`${targetPath}?id=${campaignId}`);
            }
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save schedule", "error");
        }
    };

    return (
        <div className="w-full space-y-5">
            <CampaignStepper currentStep={6} campaignId={campaignId} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">Campaign Schedule</h2>
                        <p className="text-xs text-slate-500">
                            Choose Instant Send or Timezone-based Scheduled delivery.
                        </p>
                    </div>

                    <div className="inline-flex p-1 rounded-full bg-slate-100 border border-slate-200">
                        <button
                            type="button"
                            onClick={() => setMode("instant")}
                            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer ${
                                mode === "instant" ? "bg-blue-600 text-white" : "text-slate-600"
                            }`}
                        >
                            Instant Send
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("scheduled")}
                            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer ${
                                mode === "scheduled" ? "bg-blue-600 text-white" : "text-slate-600"
                            }`}
                        >
                            Scheduled
                        </button>
                    </div>
                </div>

                {/* Speed Profile */}
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">
                        Sending Profile
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {Object.entries(SPEED_PROFILES).map(([key, prof]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => applyProfile(key)}
                                className={`py-2 px-3 rounded-lg border text-sm font-medium transition-all cursor-pointer ${
                                    speedProfile === key
                                        ? "bg-blue-600 text-white border-blue-600"
                                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                }`}
                            >
                                {prof.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Timezone & Dates (if Scheduled) */}
                {mode === "scheduled" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Timezone
                            </label>
                            <select
                                value={timezone}
                                onChange={(e) => setTimezone(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                            >
                                {TIMEZONES.map((tz) => (
                                    <option key={tz.value} value={tz.value}>
                                        {tz.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                    Start Time
                                </label>
                                <input
                                    type="time"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white text-slate-900"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                    End Time
                                </label>
                                <input
                                    type="time"
                                    value={endTime}
                                    onChange={(e) => setEndTime(e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white text-slate-900"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Start Date
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                End Date
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                            />
                        </div>
                    </div>
                )}

                {/* Daily Mail Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="border border-slate-200 rounded-lg p-3">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                            Max Daily Emails
                        </label>
                        <input
                            type="number"
                            min={1}
                            max={500}
                            value={maxDailyEmails}
                            onChange={(e) => setMaxDailyEmails(Number(e.target.value))}
                            className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm bg-white text-slate-900"
                        />
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                            Min Delay (min)
                        </label>
                        <input
                            type="number"
                            min={1}
                            max={60}
                            value={minDelayMin}
                            onChange={(e) => setMinDelayMin(Number(e.target.value))}
                            className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm bg-white text-slate-900"
                        />
                    </div>
                    <div className="border border-slate-200 rounded-lg p-3">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                            Max Delay (min)
                        </label>
                        <input
                            type="number"
                            min={1}
                            max={60}
                            value={maxDelayMin}
                            onChange={(e) => setMaxDelayMin(Number(e.target.value))}
                            className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm bg-white text-slate-900"
                        />
                    </div>
                </div>

                {/* Sending Days */}
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-700">
                            Sending Days ({sendDays.length} / 7 selected)
                        </span>
                        <div className="flex gap-2 text-xs">
                            <button
                                type="button"
                                onClick={() =>
                                    setSendDays(["monday", "tuesday", "wednesday", "thursday", "friday"])
                                }
                                className="px-2.5 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                            >
                                Weekdays
                            </button>
                            <button
                                type="button"
                                onClick={() => setSendDays(WEEK_DAYS.map((d) => d.value))}
                                className="px-2.5 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                            >
                                Everyday
                            </button>
                            <button
                                type="button"
                                onClick={() => setSendDays(["saturday", "sunday"])}
                                className="px-2.5 py-1 border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                            >
                                Weekends
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {WEEK_DAYS.map((day) => {
                            const active = sendDays.includes(day.value);
                            return (
                                <button
                                    key={day.value}
                                    type="button"
                                    onClick={() => toggleDay(day.value)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                                        active
                                            ? "bg-blue-600 text-white border-blue-600"
                                            : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                                    }`}
                                >
                                    {day.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                    <button
                        type="button"
                        onClick={() => saveSchedule("/campaign/create/distribution")}
                        className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        ← Previous
                    </button>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveSchedule(null)}
                            className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Save Draft
                        </button>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveSchedule("/campaign/create/preview")}
                            className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                        >
                            {saving ? "Saving..." : "Next Step →"}
                        </button>
                    </div>
                </div>
                </div>

                <aside className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h3 className="text-sm font-semibold text-slate-900">Schedule Summary</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            Step 6 / 7
                        </span>
                    </div>
                    <div className="space-y-2.5 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Dispatch Mode</p>
                            <p className="font-semibold text-slate-900 capitalize mt-0.5">{mode}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Speed Profile</p>
                            <p className="font-semibold text-slate-900 capitalize mt-0.5">{speedProfile}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Pacing</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                                {minDelayMin}–{maxDelayMin} min delay · {maxDailyEmails}/day
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Active Days</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                                {sendDays.length} / 7 days selected
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
