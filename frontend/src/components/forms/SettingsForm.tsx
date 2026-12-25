"use client";

import { useSettings, type UserSettings } from "@/lib/hooks/useSettings";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import TutorialModal from "./TutorialModal";
import {
    Bell,
    Bot,
    ChevronDown,
    ChevronUp,
    Clock,
    KeyRound,
    Lock,
    Mail,
    MessageCircle,
    Radar,
    Send,
    ShieldCheck,
    Siren,
    Sparkles,
} from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type TutorialTopic = "discord" | "nopecha" | "freecaptcha";
type Personality = "default" | "aggressive" | "lock-in" | "cute";
const SECRET_MASK = "********";

const sampleAlert = "🚨 New Items Detected!\n\nUniShark found 1 new items:\n\n📊 New Quizzes:\n• Quiz 3 - Algorithms (Due: Tonight at 11:59 PM)";
const alertPreviews: Record<Personality, string> = {
    default: sampleAlert,
    aggressive: `🚨🪖 LISTEN UP, CADET.\n${sampleAlert}\n\nStop doomscrolling. Open DULMS. Handle the target. No excuses, no side quests. 🫡`,
    "lock-in": `🎯 LOCK-IN BRIEF\n${sampleAlert}\n\nSignal only. Main quest updated. ✅`,
    cute: `🦈✨ Tiny Shark Update! ✨\n${sampleAlert}\n\nBestie the academic waters moved a lil. You got this fr fr 💅🌊📚`,
};

const scanIntervals = [
    { label: "2h", value: 2 },
    { label: "4h", value: 4 },
    { label: "6h", value: 6 },
    { label: "12h", value: 12 },
    { label: "Daily", value: 24 },
    { label: "Weekly", value: 168 },
];

const personalities: Array<{
    value: Personality;
    label: string;
    description: string;
    vibe: string;
    icon: typeof Bell;
}> = [
    {
        value: "default",
        label: "Default",
        description: "Clean, balanced alerts with a little shark energy. Helpful, readable, no chaos.",
        vibe: "steady mode | useful details | light bite",
        icon: Bell,
    },
    {
        value: "aggressive",
        label: "Aggressive",
        description: "Drill-sergeant pressure. Loud, blunt, and allergic to excuses when deadlines appear.",
        vibe: "LOCK IN NOW | harsh nudges | no mercy",
        icon: Siren,
    },
    {
        value: "lock-in",
        label: "Lock-In",
        description: "Zero yap. Short tactical briefs with only what changed, what is due, and what matters.",
        vibe: "focus mode | concise | main quest only",
        icon: Radar,
    },
    {
        value: "cute",
        label: "Cute",
        description: "Soft chaos, extra emojis, friendly hype, and tiny victory laps when the hunt goes well.",
        vibe: "bestie energy | cozy reminders | sparkle spam",
        icon: Sparkles,
    },
];

function Field({
    id,
    label,
    type = "text",
    value,
    onChange,
    placeholder,
    autoComplete,
    onClear,
}: {
    id: string;
    label: string;
    type?: string;
    value: string | number;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    autoComplete?: string;
    onClear?: () => void;
}) {
    const masked = Boolean(onClear) && value === SECRET_MASK;
    return (
        <div>
        <label htmlFor={id} className="block">
            <span className="mb-2 block font-body text-xs uppercase tracking-wide text-text-secondary">{label}</span>
            <input
                id={id}
                type={type}
                value={masked ? "" : value}
                onChange={onChange}
                placeholder={masked ? "Configured · enter a replacement" : placeholder}
                autoComplete={autoComplete}
                className="w-full rounded border border-accent-primary/15 bg-background-primary/55 px-3 py-2.5 font-body text-sm text-text-primary outline-none transition focus:border-accent-primary/70 focus:bg-background-primary/80 focus:shadow-glow-primary"
            />
        </label>
        {onClear && value !== "" && (
            <button type="button" aria-label={`Clear ${label}`} onClick={onClear} className="mt-2 text-xs text-accent-primary hover:underline">
                Clear
            </button>
        )}
        </div>
    );
}

function SettingCard({
    title,
    subtitle,
    icon: Icon,
    children,
}: {
    title: string;
    subtitle: string;
    icon: typeof Bell;
    children: React.ReactNode;
}) {
    return (
        <Card className="overflow-hidden rounded border-accent-primary/15 bg-background-secondary/60 p-4 shadow-none sm:p-5">
            <div className="mb-5 flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-accent-primary/20 bg-accent-primary/10 text-accent-primary">
                    <Icon size={18} />
                </div>
                <div>
                    <h2 className="font-heading text-sm text-text-heading sm:text-base">{title}</h2>
                    <p className="mt-1 max-w-2xl font-body text-xs leading-relaxed text-text-secondary sm:text-sm">
                        {subtitle}
                    </p>
                </div>
            </div>
            {children}
        </Card>
    );
}

function ToggleRow({
    label,
    description,
    checked,
    onCheckedChange,
    icon: Icon,
}: {
    label: string;
    description: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    icon: typeof Bell;
}) {
    return (
        <div className="flex items-center justify-between gap-4 rounded border border-accent-primary/10 bg-background-primary/35 p-3">
            <div className="flex min-w-0 items-center gap-3">
                <Icon size={17} className="shrink-0 text-accent-primary" />
                <div className="min-w-0">
                    <div className="font-body text-sm font-semibold text-text-primary">{label}</div>
                    <div className="font-body text-xs leading-relaxed text-text-secondary">{description}</div>
                </div>
            </div>
            <Switch
                aria-label={label}
                checked={checked}
                onCheckedChange={onCheckedChange}
                className="border-accent-primary/25 data-[state=checked]:border-accent-primary data-[state=checked]:bg-accent-primary data-[state=unchecked]:bg-background-primary"
            />
        </div>
    );
}

function SegmentedNumber({
    value,
    options,
    onChange,
}: {
    value: number;
    options: Array<{ label: string; value: number }>;
    onChange: (value: number) => void;
}) {
    return (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {options.map((option) => {
                const active = value === option.value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        onClick={() => onChange(option.value)}
                        className={[
                            "h-10 rounded border px-2 font-mono text-xs transition",
                            active
                                ? "border-accent-primary bg-accent-primary text-background-primary shadow-glow-primary"
                                : "border-accent-primary/15 bg-background-primary/35 text-text-secondary hover:border-accent-primary/60 hover:text-text-primary",
                        ].join(" ")}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

export default function SettingsForm() {
    const { settings, isLoading, updateSettingsAsync, isUpdating, resetSuspension } = useSettings();
    const { getToken } = useAuth();
    const router = useRouter();
    const [formData, setFormData] = useState<UserSettings>({});
    const [tutorialTopic, setTutorialTopic] = useState<TutorialTopic | null>(null);
    const [captchaOpen, setCaptchaOpen] = useState(false);
    const [inlineError, setInlineError] = useState("");
    const [saveStage, setSaveStage] = useState("");
    const [personality, setPersonality] = useState<Personality>("default");

    useEffect(() => {
        if (settings) {
            setFormData({
                ...settings,
                notify_via_email: settings.notify_via_email || false,
                notify_via_telegram: settings.notify_via_telegram || false,
                telegram_chat_id: settings.telegram_chat_id || "",
                deadline_reminder_hours: settings.deadline_reminder_hours ?? 24,
                deadline_notifications: settings.deadline_notifications || false,
                check_interval_hours: settings.check_interval_hours ?? 4,
                notification_personality: settings.notification_personality || "default",
            });
            setCaptchaOpen(false);
            setPersonality(personalities.find(({ value }) => value === settings.notification_personality)?.value ?? "default");
        }
    }, [settings]);

    const hasCaptchaKey = useMemo(
        () => Boolean(formData.fcb_api_key || formData.nopecha_api_key),
        [formData.fcb_api_key, formData.nopecha_api_key]
    );

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { id, value, type } = e.target;
        setInlineError("");
        if (type === "number") {
            const parsed = value === "" ? undefined : Number(value);
            setFormData((prev) => ({ ...prev, [id]: Number.isFinite(parsed) ? parsed : undefined }));
            return;
        }
        setFormData((prev) => ({ ...prev, [id]: value }));
    };

    const clearSecret = (field: "dulms_password" | "fcb_api_key" | "nopecha_api_key" | "discord_webhook") => {
        setInlineError("");
        setFormData((previous) => ({ ...previous, [field]: "" }));
    };

    const runValidatedFirstHunt = async () => {
        const token = await getToken();
        const response = await fetch("/api/settings/validate-and-hunt", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.detail || "Could not verify DULMS credentials.");
        }

        return data;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        setInlineError("");

        const webhook = formData.discord_webhook?.trim() ?? "";
        if (webhook && webhook !== SECRET_MASK && !/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(webhook)) {
            setInlineError("Enter a Discord webhook URL starting with https://discord.com/api/webhooks/.");
            return;
        }

        const interval = formData.check_interval_hours ?? 4;
        if (!Number.isInteger(interval) || interval < 1 || interval > 168) {
            setInlineError("Scan interval must be between 1 and 168 hours.");
            return;
        }

        const reminderHours = formData.deadline_reminder_hours ?? 24;
        if (!Number.isInteger(reminderHours) || reminderHours < 0 || reminderHours > 168) {
            setInlineError("Deadline reminder hours must be between 0 and 168.");
            return;
        }

        const payload = {
            ...formData,
            // A stale settings tab must not re-enable a schedule that was turned off elsewhere.
            is_automation_active: formData.is_automation_active !== settings?.is_automation_active
                ? formData.is_automation_active : undefined,
            scraping_suspended: undefined,
            discord_webhook: webhook,
            check_interval_hours: interval,
            deadline_reminder_hours: reminderHours,
            notification_personality: personality,
        };
        try {
            setSaveStage("Saving configuration...");
            await updateSettingsAsync(payload);

            if (action === "reset" && settings?.scraping_suspended) {
                await resetSuspension();
                toast.success("Suspension cleared. Automatic scanning is off.");
                setSaveStage("");
                return;
            }
            if (action !== "hunt" || !payload.dulms_password || !payload.dulms_username) {
                toast.success("Settings saved successfully!");
                setSaveStage("");
                return;
            }

            setSaveStage("Queueing manual hunt...");
            const { task_id } = await runValidatedFirstHunt();

            toast.success("Settings saved. Manual hunt queued.");
            setSaveStage("Launching dashboard...");
            router.push(`/dashboard?hunt=started${task_id ? `&taskId=${encodeURIComponent(task_id)}` : ""}`);
        } catch (error) {
            const message = error instanceof Error ? error.message : "Settings could not be saved.";
            setInlineError(message);
            setSaveStage("");
            toast.error(message);
        }
    };

    if (isLoading) {
        return <p className="p-4 font-mono text-sm text-text-secondary animate-pulse">{">"} loading configuration...</p>;
    }

    return (
        <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-6">
            <form onSubmit={handleSubmit} className="space-y-5">
                {inlineError && (
                    <div role="alert" className="rounded border border-state-error/40 bg-state-error/10 p-3 font-body text-sm text-state-error">
                        {inlineError}
                    </div>
                )}

                <SettingCard
                    title="DULMS Login"
                    subtitle="Save your credentials securely. You can start a manual hunt whenever you’re ready."
                    icon={Lock}
                >
                    <div className="mb-4 flex items-center gap-2 rounded border border-state-success/20 bg-state-success/10 p-3 text-xs text-state-success">
                        <ShieldCheck size={16} className="shrink-0" />
                        <span>Password fields are protected. Leave the password as-is to keep the current one.</span>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Field
                            id="dulms_username"
                            label="DULMS Username"
                            value={formData.dulms_username || ""}
                            onChange={handleInputChange}
                            placeholder="student123"
                            autoComplete="username"
                        />
                        <Field
                            id="dulms_password"
                            onClear={() => clearSecret("dulms_password")}
                            label="DULMS Password"
                            type="password"
                            value={formData.dulms_password || ""}
                            onChange={handleInputChange}
                            placeholder="Enter new password"
                            autoComplete="current-password"
                        />
                    </div>
                </SettingCard>

                <SettingCard
                    title="CAPTCHA Solver"
                    subtitle="CAPTCHA is currently removed from the target system, so these keys are optional unless DULMS brings it back."
                    icon={KeyRound}
                >
                    <div className="mb-3 rounded border border-accent-primary/15 bg-accent-primary/10 p-3 font-body text-xs leading-relaxed text-text-secondary">
                        CAPTCHA handling is kept ready as a fallback, but the current DULMS target flow does not require a solver.
                    </div>
                    <button
                        type="button"
                        onClick={() => setCaptchaOpen((open) => !open)}
                        className="flex w-full items-center justify-between rounded border border-accent-primary/15 bg-background-primary/35 px-3 py-3 text-left transition hover:border-accent-primary/50"
                    >
                        <span className="font-body text-sm text-text-primary">
                            {hasCaptchaKey ? "CAPTCHA keys are configured" : "CAPTCHA keys are empty"}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-xs text-accent-primary">
                            {captchaOpen ? "Collapse" : "Manage"}
                            {captchaOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                    </button>

                    {captchaOpen && (
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <div className="space-y-3 rounded border border-accent-primary/10 bg-background-primary/25 p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="font-body text-sm font-semibold text-text-primary">FreeCaptcha</div>
                                        <p className="text-xs text-text-secondary">Primary solver, recommended first.</p>
                                    </div>
                                    <button type="button" onClick={() => setTutorialTopic("freecaptcha")} className="font-mono text-xs text-accent-primary hover:text-text-heading">
                                        Guide
                                    </button>
                                </div>
                                <Field id="fcb_api_key" type="password" onClear={() => clearSecret("fcb_api_key")} label="FreeCaptcha API key" value={formData.fcb_api_key || ""} onChange={handleInputChange} placeholder="FreeCaptcha API key" />
                            </div>
                            <div className="space-y-3 rounded border border-accent-primary/10 bg-background-primary/25 p-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <div className="font-body text-sm font-semibold text-text-primary">NopeCHA</div>
                                        <p className="text-xs text-text-secondary">Backup solver for stubborn CAPTCHA runs.</p>
                                    </div>
                                    <button type="button" onClick={() => setTutorialTopic("nopecha")} className="font-mono text-xs text-accent-primary hover:text-text-heading">
                                        Guide
                                    </button>
                                </div>
                                <Field id="nopecha_api_key" type="password" onClear={() => clearSecret("nopecha_api_key")} label="NopeCHA API key" value={formData.nopecha_api_key || ""} onChange={handleInputChange} placeholder="NopeCHA API key" />
                            </div>
                        </div>
                    )}
                </SettingCard>

                <div className="grid gap-5 lg:grid-cols-2">
                    <SettingCard title="Notification Channels" subtitle="Pick where alerts should land. Discord stays active when a webhook is present." icon={Bell}>
                        <div className="space-y-3">
                            <ToggleRow
                                label="Email"
                                description="Send academic alerts to your account email."
                                checked={Boolean(formData.notify_via_email)}
                                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, notify_via_email: checked }))}
                                icon={Mail}
                            />
                            <div className="rounded border border-accent-primary/10 bg-background-primary/35 p-3">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <MessageCircle size={17} className="text-accent-primary" />
                                        <div>
                                            <div className="font-body text-sm font-semibold text-text-primary">Discord</div>
                                            <div className="font-body text-xs text-text-secondary">Rich embeds through a webhook.</div>
                                        </div>
                                    </div>
                                    <button type="button" onClick={() => setTutorialTopic("discord")} className="font-mono text-xs text-accent-primary hover:text-text-heading">
                                        Guide
                                    </button>
                                </div>
                                <Field id="discord_webhook" type="password" onClear={() => clearSecret("discord_webhook")} label="Webhook URL" value={formData.discord_webhook || ""} onChange={handleInputChange} placeholder="https://discord.com/api/webhooks/..." />
                            </div>
                            <ToggleRow
                                label="Telegram"
                                description="Instant mobile pings through UniSharkBot."
                                checked={Boolean(formData.notify_via_telegram)}
                                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, notify_via_telegram: checked }))}
                                icon={Send}
                            />
                            {formData.notify_via_telegram && (
                                <div className="space-y-2">
                                    <Field id="telegram_chat_id" label="Telegram Chat ID" value={formData.telegram_chat_id || ""} onChange={handleInputChange} placeholder="123456789" />
                                    <div className="rounded border border-accent-primary/10 bg-background-primary/35 p-3 font-body text-xs leading-relaxed text-text-secondary">
                                        Open{" "}
                                        <a
                                            href="https://t.me/UniSharkBot"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-semibold text-accent-primary underline underline-offset-2 hover:text-text-heading"
                                        >
                                            @UniSharkBot
                                        </a>
                                        , send <code className="rounded bg-background-secondary px-1 text-accent-primary">/start</code>, then use the Chat ID it gives you here.
                                    </div>
                                </div>
                            )}
                        </div>
                    </SettingCard>

                    <SettingCard title="Automation" subtitle="Control recurring hunts and deadline reminders without browser dropdowns." icon={Bot}>
                        <div className="space-y-4">
                            {settings?.scraping_suspended ? (
                                <p role="status" className="border border-state-error/40 p-3 text-sm text-text-primary">
                                    Scans are paused after repeated failures. Review your credentials and choose Save and reset.
                                    Automatic scanning will stay off until you enable it.
                                </p>
                            ) : <ToggleRow
                                label="Automated DULMS Scanning"
                                description="Turn this on and save to run scheduled checks. Manual hunts work with it off."
                                checked={Boolean(formData.is_automation_active)}
                                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_automation_active: checked }))}
                                icon={Radar}
                            />}
                            {formData.is_automation_active && (
                                <div>
                                    <div className="mb-2 font-body text-xs uppercase tracking-wide text-text-secondary">Scan Frequency</div>
                                    <SegmentedNumber
                                        value={formData.check_interval_hours ?? 4}
                                        options={scanIntervals}
                                        onChange={(value) => setFormData((prev) => ({ ...prev, check_interval_hours: value }))}
                                    />
                                </div>
                            )}
                            <ToggleRow
                                label="Deadline Reminders"
                                description="Warn you before assignments and quizzes close."
                                checked={Boolean(formData.deadline_notifications)}
                                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, deadline_notifications: checked }))}
                                icon={Clock}
                            />
                            {formData.deadline_notifications && (
                                <Field
                                    id="deadline_reminder_hours"
                                    label="Hours Before Deadline"
                                    type="number"
                                    value={formData.deadline_reminder_hours ?? ""}
                                    onChange={handleInputChange}
                                    placeholder="24"
                                />
                            )}
                        </div>
                    </SettingCard>
                </div>

                <SettingCard title="Shark Personality Protocol" subtitle="Tune the notification voice used across Telegram alerts, bot replies, and hunt updates." icon={Sparkles}>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {personalities.map((item) => {
                            const Icon = item.icon;
                            const active = personality === item.value;
                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setPersonality(item.value)}
                                    className={[
                                        "min-h-[148px] rounded border p-3 text-left transition",
                                        active
                                            ? "border-accent-primary bg-accent-primary/15 shadow-glow-primary"
                                            : "border-accent-primary/15 bg-background-primary/35 hover:border-accent-primary/60",
                                    ].join(" ")}
                                >
                                    <Icon size={18} className="mb-3 text-accent-primary" />
                                    <div className="font-body text-sm font-semibold text-text-primary">{item.label}</div>
                                    <p className="mt-1 font-body text-xs leading-relaxed text-text-secondary">{item.description}</p>
                                    <div className="mt-3 rounded border border-accent-primary/10 bg-background-primary/40 px-2 py-1 font-mono text-[10px] uppercase leading-relaxed text-accent-primary/90">
                                        {item.vibe}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                    <div className="hud-card relative mt-4 p-4" aria-live="polite">
                        <h3 className="mb-3 font-body text-sm text-accent-primary">Telegram alert preview</h3>
                        <p className="whitespace-pre-wrap break-words font-body text-sm text-text-primary">{alertPreviews[personality]}</p>
                    </div>
                </SettingCard>

                <div className="sticky bottom-3 z-20 rounded border border-accent-primary/15 bg-background-secondary/90 p-3 pr-16 backdrop-blur">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="font-body text-xs text-text-secondary">
                            {saveStage || (formData.is_automation_active
                                ? "Scheduled scans will run at your selected interval."
                                : "Automatic scans are off. Saving alone won’t start a hunt.")}
                        </div>
                        <div className="flex flex-wrap gap-2 sm:shrink-0">
                            <Button type="submit" value="save" variant="outline" disabled={isUpdating || Boolean(saveStage)} className="px-4 text-xs">
                                Save only
                            </Button>
                            <Button type="submit" value={settings?.scraping_suspended ? "reset" : "hunt"}
                                disabled={isUpdating || Boolean(saveStage) || (!settings?.scraping_suspended && (!formData.dulms_username || !formData.dulms_password))}
                                className="px-4 text-xs">
                                {settings?.scraping_suspended ? "Save and reset" : "Save and hunt"}
                            </Button>
                        </div>
                    </div>
                </div>

                <TutorialModal isOpen={!!tutorialTopic} onClose={() => setTutorialTopic(null)} topic={tutorialTopic} />
            </form>
        </div>
    );
}
