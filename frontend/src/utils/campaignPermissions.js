/**
 * Centralized Campaign Permissions, Row Actions, Field Edit Locks, and Wizard Step Gating.
 */

const normalizeStatus = (status) => {
    if (!status) return "draft";
    if (status === "active") return "running";
    if (status === "cancelled") return "stopped";
    return status;
};

/**
 * Returns allowed row menu action keys for a campaign based on its status.
 */
export function getCampaignRowActions(rawStatus) {
    const status = normalizeStatus(rawStatus);
    switch (status) {
        case "draft":
            return ["preview", "activate", "edit", "delete"];
        case "scheduled":
            return ["preview", "addLeads", "edit", "moveToDraft", "stop"];
        case "running":
            return ["preview", "addLeads", "edit", "pause", "stop", "analytics"];
        case "paused":
            return ["preview", "addLeads", "resume", "edit", "stop", "analytics"];
        case "stopped":
            return ["preview", "copy", "analytics", "delete"];
        case "completed":
            return ["preview", "copy", "analytics"];
        default:
            return ["preview"];
    }
}

/**
 * Controls which field groups are editable for a given campaign status.
 */
export function isFieldEditable(rawStatus, fieldGroup) {
    const status = normalizeStatus(rawStatus);
    switch (fieldGroup) {
        case "info":
            return ["draft", "scheduled", "paused", "stopped"].includes(status);
        case "email":
        case "template":
            return ["draft", "scheduled", "paused"].includes(status);
        case "campaignType":
        case "followUps":
        case "stopOnReply":
        case "leads":
        case "accounts":
        case "distribution":
            return status === "draft";
        case "scheduleWindow":
            return ["draft", "scheduled"].includes(status);
        case "scheduleLimits":
            return ["draft", "scheduled", "running", "paused"].includes(status);
        default:
            return status === "draft";
    }
}

export function canLaunchCampaign(rawStatus) {
    const status = normalizeStatus(rawStatus);
    return ["draft", "scheduled", "paused", "stopped"].includes(status);
}

export function isStepCompleted(stepKey, campaign) {
    if (!campaign) return false;
    const totalLeads = campaign.leadIds?.length || campaign.recipientCount || 0;
    const totalAccounts = campaign.accountIds?.length || 0;

    switch (stepKey) {
        case "config":
            return Boolean(campaign._id && campaign.name?.trim() && campaign.category);
        case "email":
            return Boolean(
                campaign.initialEmail?.subject?.trim() && campaign.initialEmail?.bodyHtml?.trim()
            );
        case "leads":
            return totalLeads > 0;
        case "accounts":
            return totalAccounts > 0 && totalAccounts <= totalLeads;
        case "distribution": {
            if (campaign.distributionMode !== "manual") return totalAccounts > 0;
            const assigned = (campaign.manualDistribution || []).reduce(
                (sum, d) => sum + (Number(d.leadCount) || 0),
                0
            );
            return totalLeads > 0 && assigned === totalLeads;
        }
        case "schedule": {
            const s = campaign.schedule;
            if (!s) return false;
            const hasDays = Array.isArray(s.sendDays) && s.sendDays.length > 0;
            const hasStart = s.mode === "instant" || Boolean(s.startDate);
            return Boolean(s.mode && s.timezone && hasDays && hasStart);
        }
        default:
            return false;
    }
}

const STEP_KEYS = ["config", "email", "leads", "accounts", "distribution", "schedule", "preview"];

/**
 * Determines whether a wizard step (1..7) can be navigated to.
 * Non-draft campaigns allow jumping to any step to view/edit allowed fields.
 */
export function canAccessStep(stepNumber, campaign) {
    if (stepNumber <= 1) return true;
    if (!campaign?._id) return false;
    if (normalizeStatus(campaign.status) !== "draft") return true;

    for (let i = 0; i < stepNumber - 1; i++) {
        if (!isStepCompleted(STEP_KEYS[i], campaign)) {
            return false;
        }
    }
    return true;
}
