import { logger } from "@cadence/logger";
import { sweepDueDates } from "./sweep";

const TWELVE_HOURS = 12 * 60 * 60 * 1000;

// Run the due-date sweep periodically. Self-contained so self-hosters get due/overdue
// notifications out of the box; a production deployment may prefer an external cron instead.
export function startDueDateSweeps() {
  const run = () => {
    sweepDueDates().catch((error) => logger.error({ error }, "due-date sweep failed"));
  };
  // First run a minute after boot (let the server settle), then every 12 hours.
  setTimeout(run, 60_000);
  setInterval(run, TWELVE_HOURS);
}
