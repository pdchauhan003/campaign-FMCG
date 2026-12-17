export const CAMPAIGN_CATEGORIES = [
    { value: "cold-outreach", label: "Cold Outreach" },
    { value: "follow-up", label: "Follow-up" },
    { value: "newsletter", label: "Newsletter" },
    { value: "promotional", label: "Promotional" },
    { value: "transactional", label: "Transactional" },
    { value: "welcome-series", label: "Welcome Series" },
    { value: "general", label: "General" },
    { value: "other", label: "Other" }
];

export const CAMPAIGN_TYPES = [
    { value: "single", label: "Initial Email" },
    { value: "with_follow_ups", label: "Follow-up Sequence" }
];

export const CAMPAIGN_STATUSES = [
    { value: "draft", label: "Draft" },
    { value: "scheduled", label: "Scheduled" },
    { value: "running", label: "Running" },
    { value: "paused", label: "Paused" },
    { value: "stopped", label: "Stopped" },
    { value: "completed", label: "Completed" }
];

export const SPEED_PROFILES = {
    safe: { label: "Safe", maxDailyEmails: 20, minDelayMin: 5, maxDelayMin: 10 },
    standard: { label: "Standard", maxDailyEmails: 40, minDelayMin: 3, maxDelayMin: 6 },
    aggressive: { label: "Aggressive", maxDailyEmails: 80, minDelayMin: 2, maxDelayMin: 4 }
};

export const WEEK_DAYS = [
    { value: "monday", label: "Monday" },
    { value: "tuesday", label: "Tuesday" },
    { value: "wednesday", label: "Wednesday" },
    { value: "thursday", label: "Thursday" },
    { value: "friday", label: "Friday" },
    { value: "saturday", label: "Saturday" },
    { value: "sunday", label: "Sunday" }
];

export const TIMEZONES = [
    { value: "Asia/Kolkata", label: "India (IST)" },
    { value: "UTC", label: "UTC" },
    { value: "America/New_York", label: "US Eastern (EST)" },
    { value: "America/Los_Angeles", label: "US Pacific (PST)" },
    { value: "Europe/London", label: "London (GMT)" }
];
