/**
 * Shared campaign wizard calculation and payload builder handlers.
 */
export function distributeLeadsEqually(accounts = [], totalLeads = 0) {
    const map = {};
    if (accounts.length === 0) return map;
    const base = Math.floor(totalLeads / accounts.length);
    let rem = totalLeads % accounts.length;
    accounts.forEach((acc) => {
        map[acc._id] = base + (rem > 0 ? 1 : 0);
        if (rem > 0) rem -= 1;
    });
    return map;
}

export function buildInitialAllocations(campaign) {
    if (!campaign) return {};
    const accs = campaign.accountIds || [];
    const total = campaign.leadIds?.length || campaign.recipientCount || 0;
    if (campaign.manualDistribution?.length > 0) {
        const map = {};
        campaign.manualDistribution.forEach((d) => {
            map[d.accountId] = d.leadCount;
        });
        return map;
    }
    return distributeLeadsEqually(accs, total);
}

export function buildSchedulePayload({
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
}) {
    return {
        schedule: {
            mode,
            speedProfile,
            timezone,
            startDate: startDate || null,
            endDate: endDate || null,
            startTime,
            endTime,
            sendDays,
            sendGapMinMs: minDelayMin * 60000,
            sendGapMaxMs: Math.max(minDelayMin, maxDelayMin) * 60000,
            sendDelaySeconds: minDelayMin * 60,
            maxDailyEmails
        },
        currentStep: 6
    };
}
