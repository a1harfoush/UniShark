import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import js from "@eslint/js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
});

export default [{
    ignores: ["**/dist", "**/.next"],
}, ...compat.extends("next/core-web-vitals", "next/typescript"), {
    rules: {
        "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
}, {
    // Existing scrape adapters, storage records, and their fixtures accept variable shapes.
    files: [
        "src/components/dashboard/AutomationStatus.tsx",
        "src/components/dashboard/DashboardStats.tsx",
        "src/components/dashboard/HuntFeedTimeline.tsx",
        "src/components/dashboard/LiveScanningDisplay.tsx",
        "src/components/dashboard/LocalDataArchive.tsx",
        "src/components/dashboard/TacticalScheduleWidget.tsx",
        "src/components/error-boundaries/__tests__/DashboardErrorBoundary.test.tsx",
        "src/components/history/HistoryStats.tsx",
        "src/components/history/ScrapeHistoryLog.tsx",
        "src/components/history/TerminalModal.tsx",
        "src/components/ui/RetryProgressIndicator.tsx",
        "src/components/ui/SystemHealthIndicator.tsx",
        "src/components/ui/__tests__/RetryProgressIndicator.test.tsx",
        "src/lib/data-integrity-monitor.ts",
        "src/lib/data-migration.ts",
        "src/lib/data-processing.ts",
        "src/lib/data-recovery-engine.ts",
        "src/lib/enhanced-local-storage.ts",
        "src/lib/hooks/useDashboardData.ts",
        "src/lib/hooks/useEnhancedLocalStorage.ts",
        "src/lib/hooks/useHistoryData.ts",
        "src/lib/hooks/useLocalScrapeData.ts",
        "src/lib/hooks/useReliabilityMetrics.ts",
        "src/lib/hooks/__tests__/data-flow-integration.test.tsx",
        "src/lib/hooks/__tests__/useLocalScrapeData.test.ts",
        "src/lib/logger.ts",
        "src/lib/network-monitor.ts",
        "src/lib/performance-monitor.ts",
        "src/lib/recovery-strategies.ts",
        "src/lib/smart-data-merger.ts",
        "src/lib/__tests__/data-processing-edge-cases.test.ts",
        "src/lib/__tests__/data-processing.test.ts",
        "src/lib/__tests__/logger.test.ts",
        "src/lib/__tests__/network-monitor.test.ts",
        "src/lib/__tests__/performance-monitor.test.ts",
        "src/lib/__tests__/smart-data-merger.test.ts",
    ],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
}];
