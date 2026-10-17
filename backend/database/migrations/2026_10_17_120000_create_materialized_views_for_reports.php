<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Migration to create Materialized Views for Reports & Analytics (Phase 1.2.4, FR-30, FR-30أ, FR-30ج, ADR-018, US-103).
 *
 * Provides aggregated reporting views:
 * 1. mv_progress_reports: Team stage progress, milestones, completion rate, late submissions.
 * 2. mv_distribution_reports: Supervisor student distribution, capacity utilization, waitlists.
 * 3. mv_performance_reports: Academic evaluation metrics, numeric grades, pass/fail results.
 * 4. mv_activity_reports: Collaborative activity, meetings, documented minutes, messages, revisions.
 *
 * In PostgreSQL, these are created as true MATERIALIZED VIEWs with unique and filter indexes.
 * In SQLite (for fast local test suite), standard VIEWs are created.
 */
return new class extends Migration
{
    public function up(): void
    {
        $isPgsql = DB::getDriverName() === 'pgsql';

        // 1. mv_progress_reports
        if ($isPgsql) {
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_progress_reports CASCADE');
            DB::statement("
                CREATE MATERIALIZED VIEW mv_progress_reports AS
                SELECT 
                    t.id AS team_id,
                    t.name AS team_name,
                    t.status AS team_status,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    t.leader_id,
                    u_ld.name AS leader_name,
                    COALESCE(tm.members_count, 0) AS members_count,
                    COALESCE(stg.total_stages, 0) AS total_stages,
                    COALESCE(sub.submitted_stages, 0) AS submitted_stages,
                    COALESCE(ev.evaluated_stages, 0) AS evaluated_stages,
                    COALESCE(ev.passed_stages, 0) AS passed_stages,
                    COALESCE(sub.late_submissions_count, 0) AS late_submissions_count,
                    CASE 
                        WHEN COALESCE(stg.total_stages, 0) = 0 THEN 0.0
                        ELSE ROUND((COALESCE(ev.evaluated_stages, 0) * 100.0) / stg.total_stages, 2)
                    END AS completion_rate,
                    sub.last_submission_at
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN users u_ld ON u_ld.id = t.leader_id
                LEFT JOIN (
                    SELECT team_id, COUNT(*) AS members_count
                    FROM team_members
                    GROUP BY team_id
                ) tm ON tm.team_id = t.id
                LEFT JOIN (
                    SELECT team_id, COUNT(*) AS total_stages
                    FROM stages
                    GROUP BY team_id
                ) stg ON stg.team_id = t.id
                LEFT JOIN (
                    SELECT team_id, 
                           COUNT(*) AS submitted_stages,
                           SUM(CASE WHEN is_late = true THEN 1 ELSE 0 END) AS late_submissions_count,
                           MAX(created_at) AS last_submission_at
                    FROM submissions
                    GROUP BY team_id
                ) sub ON sub.team_id = t.id
                LEFT JOIN (
                    SELECT team_id,
                           COUNT(*) AS evaluated_stages,
                           SUM(CASE WHEN pass_fail = true THEN 1 ELSE 0 END) AS passed_stages
                    FROM evaluations
                    WHERE status = 'approved'
                    GROUP BY team_id
                ) ev ON ev.team_id = t.id
                WITH DATA
            ");

            DB::statement('CREATE UNIQUE INDEX uq_mv_progress_reports_team_id ON mv_progress_reports(team_id)');
            DB::statement('CREATE INDEX idx_mv_progress_reports_filters ON mv_progress_reports(faculty_id, department_id, supervisor_id, academic_term_id)');
        } else {
            DB::statement('DROP VIEW IF EXISTS mv_progress_reports');
            DB::statement("
                CREATE VIEW mv_progress_reports AS
                SELECT 
                    t.id AS team_id,
                    t.name AS team_name,
                    t.status AS team_status,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    t.leader_id,
                    u_ld.name AS leader_name,
                    COALESCE(tm.members_count, 0) AS members_count,
                    COALESCE(stg.total_stages, 0) AS total_stages,
                    COALESCE(sub.submitted_stages, 0) AS submitted_stages,
                    COALESCE(ev.evaluated_stages, 0) AS evaluated_stages,
                    COALESCE(ev.passed_stages, 0) AS passed_stages,
                    COALESCE(sub.late_submissions_count, 0) AS late_submissions_count,
                    CASE 
                        WHEN COALESCE(stg.total_stages, 0) = 0 THEN 0.0
                        ELSE ROUND((COALESCE(ev.evaluated_stages, 0) * 100.0) / stg.total_stages, 2)
                    END AS completion_rate,
                    sub.last_submission_at
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN users u_ld ON u_ld.id = t.leader_id
                LEFT JOIN (
                    SELECT team_id, COUNT(*) AS members_count
                    FROM team_members
                    GROUP BY team_id
                ) tm ON tm.team_id = t.id
                LEFT JOIN (
                    SELECT team_id, COUNT(*) AS total_stages
                    FROM stages
                    GROUP BY team_id
                ) stg ON stg.team_id = t.id
                LEFT JOIN (
                    SELECT team_id, 
                           COUNT(*) AS submitted_stages,
                           SUM(CASE WHEN is_late = 1 OR is_late = true THEN 1 ELSE 0 END) AS late_submissions_count,
                           MAX(created_at) AS last_submission_at
                    FROM submissions
                    GROUP BY team_id
                ) sub ON sub.team_id = t.id
                LEFT JOIN (
                    SELECT team_id,
                           COUNT(*) AS evaluated_stages,
                           SUM(CASE WHEN pass_fail = 1 OR pass_fail = true THEN 1 ELSE 0 END) AS passed_stages
                    FROM evaluations
                    WHERE status = 'approved'
                    GROUP BY team_id
                ) ev ON ev.team_id = t.id
            ");
        }

        // 2. mv_distribution_reports
        if ($isPgsql) {
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_distribution_reports CASCADE');
            DB::statement("
                CREATE MATERIALIZED VIEW mv_distribution_reports AS
                SELECT
                    sp.id AS supervisor_id,
                    u_sp.name AS supervisor_name,
                    u_sp.university_email AS supervisor_email,
                    u_sp.department_id,
                    d.name AS department_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    at.id AS academic_term_id,
                    at.name AS academic_term_name,
                    sp.capacity,
                    sp.is_accepting_registrations,
                    COALESCE(reg.registered_students_count, 0) AS registered_students_count,
                    COALESCE(wt.waitlist_count, 0) AS waitlist_count,
                    COALESCE(tms.forming_teams_count, 0) AS forming_teams_count,
                    COALESCE(tms.locked_teams_count, 0) AS locked_teams_count,
                    COALESCE(tms.total_teams_count, 0) AS total_teams_count,
                    CASE 
                        WHEN sp.capacity = 0 THEN 0.0
                        ELSE ROUND((COALESCE(reg.registered_students_count, 0) * 100.0) / sp.capacity, 2)
                    END AS capacity_utilization
                FROM supervisor_profiles sp
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                CROSS JOIN academic_terms at
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id, COUNT(*) AS registered_students_count
                    FROM supervisor_registrations
                    WHERE status = 'active'
                    GROUP BY supervisor_id, academic_term_id
                ) reg ON reg.supervisor_id = sp.id AND reg.academic_term_id = at.id
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id, COUNT(*) AS waitlist_count
                    FROM waitlist
                    WHERE status = 'waiting'
                    GROUP BY supervisor_id, academic_term_id
                ) wt ON wt.supervisor_id = sp.id AND wt.academic_term_id = at.id
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id,
                           COUNT(*) AS total_teams_count,
                           SUM(CASE WHEN status = 'forming' THEN 1 ELSE 0 END) AS forming_teams_count,
                           SUM(CASE WHEN status = 'locked' THEN 1 ELSE 0 END) AS locked_teams_count
                    FROM teams
                    GROUP BY supervisor_id, academic_term_id
                ) tms ON tms.supervisor_id = sp.id AND tms.academic_term_id = at.id
                WITH DATA
            ");

            DB::statement('CREATE UNIQUE INDEX uq_mv_dist_reports_sup_term ON mv_distribution_reports(supervisor_id, academic_term_id)');
            DB::statement('CREATE INDEX idx_mv_distribution_reports_filters ON mv_distribution_reports(faculty_id, department_id, academic_term_id)');
        } else {
            DB::statement('DROP VIEW IF EXISTS mv_distribution_reports');
            DB::statement("
                CREATE VIEW mv_distribution_reports AS
                SELECT
                    sp.id AS supervisor_id,
                    u_sp.name AS supervisor_name,
                    u_sp.university_email AS supervisor_email,
                    u_sp.department_id,
                    d.name AS department_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    at.id AS academic_term_id,
                    at.name AS academic_term_name,
                    sp.capacity,
                    sp.is_accepting_registrations,
                    COALESCE(reg.registered_students_count, 0) AS registered_students_count,
                    COALESCE(wt.waitlist_count, 0) AS waitlist_count,
                    COALESCE(tms.forming_teams_count, 0) AS forming_teams_count,
                    COALESCE(tms.locked_teams_count, 0) AS locked_teams_count,
                    COALESCE(tms.total_teams_count, 0) AS total_teams_count,
                    CASE 
                        WHEN sp.capacity = 0 THEN 0.0
                        ELSE ROUND((COALESCE(reg.registered_students_count, 0) * 100.0) / sp.capacity, 2)
                    END AS capacity_utilization
                FROM supervisor_profiles sp
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                CROSS JOIN academic_terms at
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id, COUNT(*) AS registered_students_count
                    FROM supervisor_registrations
                    WHERE status = 'active'
                    GROUP BY supervisor_id, academic_term_id
                ) reg ON reg.supervisor_id = sp.id AND reg.academic_term_id = at.id
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id, COUNT(*) AS waitlist_count
                    FROM waitlist
                    WHERE status = 'waiting'
                    GROUP BY supervisor_id, academic_term_id
                ) wt ON wt.supervisor_id = sp.id AND wt.academic_term_id = at.id
                LEFT JOIN (
                    SELECT supervisor_id, academic_term_id,
                           COUNT(*) AS total_teams_count,
                           SUM(CASE WHEN status = 'forming' THEN 1 ELSE 0 END) AS forming_teams_count,
                           SUM(CASE WHEN status = 'locked' THEN 1 ELSE 0 END) AS locked_teams_count
                    FROM teams
                    GROUP BY supervisor_id, academic_term_id
                ) tms ON tms.supervisor_id = sp.id AND tms.academic_term_id = at.id
            ");
        }

        // 3. mv_performance_reports
        if ($isPgsql) {
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_performance_reports CASCADE');
            DB::statement("
                CREATE MATERIALIZED VIEW mv_performance_reports AS
                SELECT
                    t.id AS team_id,
                    t.name AS team_name,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    COALESCE(ev.evaluations_count, 0) AS evaluations_count,
                    COALESCE(ev.numeric_evaluations_count, 0) AS numeric_evaluations_count,
                    COALESCE(ev.pass_fail_evaluations_count, 0) AS pass_fail_evaluations_count,
                    COALESCE(ev.passed_count, 0) AS passed_count,
                    COALESCE(ev.failed_count, 0) AS failed_count,
                    ROUND(COALESCE(ev.average_score, 0), 2) AS average_score,
                    COALESCE(ev.min_score, 0) AS min_score,
                    COALESCE(ev.max_score, 0) AS max_score,
                    ev.last_evaluated_at
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN (
                    SELECT team_id,
                           COUNT(*) AS evaluations_count,
                           SUM(CASE WHEN score_numeric IS NOT NULL THEN 1 ELSE 0 END) AS numeric_evaluations_count,
                           SUM(CASE WHEN pass_fail IS NOT NULL THEN 1 ELSE 0 END) AS pass_fail_evaluations_count,
                           SUM(CASE WHEN pass_fail = true THEN 1 ELSE 0 END) AS passed_count,
                           SUM(CASE WHEN pass_fail = false THEN 1 ELSE 0 END) AS failed_count,
                           AVG(score_numeric) AS average_score,
                           MIN(score_numeric) AS min_score,
                           MAX(score_numeric) AS max_score,
                           MAX(approved_at) AS last_evaluated_at
                    FROM evaluations
                    WHERE status = 'approved'
                    GROUP BY team_id
                ) ev ON ev.team_id = t.id
                WITH DATA
            ");

            DB::statement('CREATE UNIQUE INDEX uq_mv_performance_reports_team_id ON mv_performance_reports(team_id)');
            DB::statement('CREATE INDEX idx_mv_performance_reports_filters ON mv_performance_reports(faculty_id, department_id, supervisor_id, academic_term_id)');
        } else {
            DB::statement('DROP VIEW IF EXISTS mv_performance_reports');
            DB::statement("
                CREATE VIEW mv_performance_reports AS
                SELECT
                    t.id AS team_id,
                    t.name AS team_name,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    COALESCE(ev.evaluations_count, 0) AS evaluations_count,
                    COALESCE(ev.numeric_evaluations_count, 0) AS numeric_evaluations_count,
                    COALESCE(ev.pass_fail_evaluations_count, 0) AS pass_fail_evaluations_count,
                    COALESCE(ev.passed_count, 0) AS passed_count,
                    COALESCE(ev.failed_count, 0) AS failed_count,
                    ROUND(COALESCE(ev.average_score, 0), 2) AS average_score,
                    COALESCE(ev.min_score, 0) AS min_score,
                    COALESCE(ev.max_score, 0) AS max_score,
                    ev.last_evaluated_at
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN (
                    SELECT team_id,
                           COUNT(*) AS evaluations_count,
                           SUM(CASE WHEN score_numeric IS NOT NULL THEN 1 ELSE 0 END) AS numeric_evaluations_count,
                           SUM(CASE WHEN pass_fail IS NOT NULL THEN 1 ELSE 0 END) AS pass_fail_evaluations_count,
                           SUM(CASE WHEN pass_fail = 1 OR pass_fail = true THEN 1 ELSE 0 END) AS passed_count,
                           SUM(CASE WHEN pass_fail = 0 OR pass_fail = false THEN 1 ELSE 0 END) AS failed_count,
                           AVG(score_numeric) AS average_score,
                           MIN(score_numeric) AS min_score,
                           MAX(score_numeric) AS max_score,
                           MAX(approved_at) AS last_evaluated_at
                    FROM evaluations
                    WHERE status = 'approved'
                    GROUP BY team_id
                ) ev ON ev.team_id = t.id
            ");
        }

        // 4. mv_activity_reports
        if ($isPgsql) {
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_activity_reports CASCADE');
            DB::statement("
                CREATE MATERIALIZED VIEW mv_activity_reports AS
                SELECT
                    t.id AS team_id,
                    t.name AS team_name,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    COALESCE(m.total_meetings, 0) AS total_meetings,
                    COALESCE(m.completed_meetings, 0) AS completed_meetings,
                    COALESCE(m.minutes_count, 0) AS minutes_count,
                    COALESCE(m.supervisor_notes_count, 0) AS supervisor_notes_count,
                    COALESCE(msg.messages_count, 0) AS messages_count,
                    COALESCE(rev.revision_requests_count, 0) AS revision_requests_count,
                    COALESCE(rev.open_revision_requests, 0) AS open_revision_requests
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN (
                    SELECT 
                        mt.team_id,
                        COUNT(mt.id) AS total_meetings,
                        SUM(CASE WHEN mt.status = 'completed' THEN 1 ELSE 0 END) AS completed_meetings,
                        COUNT(mm.id) AS minutes_count,
                        SUM(CASE WHEN mm.supervisor_note IS NOT NULL THEN 1 ELSE 0 END) AS supervisor_notes_count
                    FROM meetings mt
                    LEFT JOIN meeting_minutes mm ON mm.meeting_id = mt.id
                    GROUP BY mt.team_id
                ) m ON m.team_id = t.id
                LEFT JOIN (
                    SELECT c.team_id, COUNT(ms.id) AS messages_count
                    FROM conversations c
                    JOIN messages ms ON ms.conversation_id = c.id
                    GROUP BY c.team_id
                ) msg ON msg.team_id = t.id
                LEFT JOIN (
                    SELECT 
                        sub.team_id,
                        COUNT(srr.id) AS revision_requests_count,
                        SUM(CASE WHEN srr.status = 'open' THEN 1 ELSE 0 END) AS open_revision_requests
                    FROM submission_revision_requests srr
                    JOIN submissions sub ON sub.id = srr.submission_id
                    GROUP BY sub.team_id
                ) rev ON rev.team_id = t.id
                WITH DATA
            ");

            DB::statement('CREATE UNIQUE INDEX uq_mv_activity_reports_team_id ON mv_activity_reports(team_id)');
            DB::statement('CREATE INDEX idx_mv_activity_reports_filters ON mv_activity_reports(faculty_id, department_id, supervisor_id, academic_term_id)');
        } else {
            DB::statement('DROP VIEW IF EXISTS mv_activity_reports');
            DB::statement("
                CREATE VIEW mv_activity_reports AS
                SELECT
                    t.id AS team_id,
                    t.name AS team_name,
                    t.academic_term_id,
                    at.name AS academic_term_name,
                    d.faculty_id,
                    f.name AS faculty_name,
                    u_sp.department_id,
                    d.name AS department_name,
                    t.supervisor_id,
                    u_sp.name AS supervisor_name,
                    COALESCE(m.total_meetings, 0) AS total_meetings,
                    COALESCE(m.completed_meetings, 0) AS completed_meetings,
                    COALESCE(m.minutes_count, 0) AS minutes_count,
                    COALESCE(m.supervisor_notes_count, 0) AS supervisor_notes_count,
                    COALESCE(msg.messages_count, 0) AS messages_count,
                    COALESCE(rev.revision_requests_count, 0) AS revision_requests_count,
                    COALESCE(rev.open_revision_requests, 0) AS open_revision_requests
                FROM teams t
                JOIN academic_terms at ON at.id = t.academic_term_id
                JOIN supervisor_profiles sp ON sp.id = t.supervisor_id
                JOIN users u_sp ON u_sp.id = sp.user_id
                LEFT JOIN departments d ON d.id = u_sp.department_id
                LEFT JOIN faculties f ON f.id = d.faculty_id
                LEFT JOIN (
                    SELECT 
                        mt.team_id,
                        COUNT(mt.id) AS total_meetings,
                        SUM(CASE WHEN mt.status = 'completed' THEN 1 ELSE 0 END) AS completed_meetings,
                        COUNT(mm.id) AS minutes_count,
                        SUM(CASE WHEN mm.supervisor_note IS NOT NULL THEN 1 ELSE 0 END) AS supervisor_notes_count
                    FROM meetings mt
                    LEFT JOIN meeting_minutes mm ON mm.meeting_id = mt.id
                    GROUP BY mt.team_id
                ) m ON m.team_id = t.id
                LEFT JOIN (
                    SELECT c.team_id, COUNT(ms.id) AS messages_count
                    FROM conversations c
                    JOIN messages ms ON ms.conversation_id = c.id
                    GROUP BY c.team_id
                ) msg ON msg.team_id = t.id
                LEFT JOIN (
                    SELECT 
                        sub.team_id,
                        COUNT(srr.id) AS revision_requests_count,
                        SUM(CASE WHEN srr.status = 'open' THEN 1 ELSE 0 END) AS open_revision_requests
                    FROM submission_revision_requests srr
                    JOIN submissions sub ON sub.id = srr.submission_id
                    GROUP BY sub.team_id
                ) rev ON rev.team_id = t.id
            ");
        }
    }

    public function down(): void
    {
        $isPgsql = DB::getDriverName() === 'pgsql';

        if ($isPgsql) {
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_activity_reports CASCADE');
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_performance_reports CASCADE');
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_distribution_reports CASCADE');
            DB::statement('DROP MATERIALIZED VIEW IF EXISTS mv_progress_reports CASCADE');
        } else {
            DB::statement('DROP VIEW IF EXISTS mv_activity_reports');
            DB::statement('DROP VIEW IF EXISTS mv_performance_reports');
            DB::statement('DROP VIEW IF EXISTS mv_distribution_reports');
            DB::statement('DROP VIEW IF EXISTS mv_progress_reports');
        }
    }
};
