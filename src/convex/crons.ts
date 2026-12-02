import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// 21:00 UTC is 02:30 in India, a quiet time for most institutes
crons.cron("extend timetable sessions", "0 21 * * *", internal.schedule.internal.extendSessions, {});

export default crons;
