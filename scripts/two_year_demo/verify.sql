WITH checks(name, failures) AS (
  SELECT 'enrollment dates', count(*) FROM course_enrollments e
    JOIN users s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id
    JOIN users l ON l.id=c.lecturer_id
    WHERE s.created_at>e.enrolled_at OR c.created_at>e.enrolled_at OR l.created_at>c.created_at
  UNION ALL SELECT 'attempt dates or ownership', count(*) FROM branching_attempts a
    JOIN cases c ON c.id=a.case_id
    LEFT JOIN course_enrollments e ON e.course_id=c.course_id AND e.student_id=a.student_id
    WHERE e.id IS NULL OR c.status<>'PUBLISHED' OR a.started_at<greatest(c.updated_at,e.enrolled_at)
       OR a.completed_at<a.started_at OR a.attempt_number>c.max_attempts
  UNION ALL SELECT 'review dates or ownership', count(*) FROM review_study_submissions s
    JOIN cases c ON c.id=s.case_id
    LEFT JOIN course_enrollments e ON e.course_id=c.course_id AND e.student_id=s.student_id
    WHERE e.id IS NULL OR c.status<>'PUBLISHED' OR s.submitted_at<greatest(c.updated_at,e.enrolled_at)
  UNION ALL SELECT 'duplicate analyses', count(*)-count(distinct student_analysis) FROM review_study_submissions
  UNION ALL SELECT 'sessions', count(*) FROM challenge_support_sessions s
    LEFT JOIN student_reasoning r ON r.id=s.reasoning_id
    LEFT JOIN review_study_submissions b ON b.id=s.review_submission_id
    WHERE s.created_at<coalesce(r.submitted_at,b.submitted_at)
  UNION ALL SELECT 'message dates', count(*) FROM challenge_messages m JOIN challenge_support_sessions s ON s.id=m.session_id
    WHERE m.created_at NOT BETWEEN s.created_at AND s.updated_at
  UNION ALL SELECT 'feedback', count(*) FROM lecturer_feedback f
    LEFT JOIN branching_attempts a ON a.id=f.branching_attempt_id
    LEFT JOIN review_study_submissions r ON r.id=f.review_submission_id
    JOIN cases c ON c.id=coalesce(a.case_id,r.case_id)
    WHERE f.lecturer_id<>c.created_by OR f.created_at<coalesce(a.completed_at,r.submitted_at)
       OR f.created_at>coalesce(a.reflection_submitted_at,r.reflection_submitted_at)
  UNION ALL SELECT 'audit dates', count(*) FROM audit_events e JOIN users u ON u.id=e.actor_id
    WHERE e.created_at<u.created_at
  UNION ALL SELECT 'branch edges', count(*) FROM case_options o
    JOIN case_nodes a ON a.id=o.node_id JOIN case_nodes b ON b.id=o.next_node_id
    WHERE b.case_id<>a.case_id OR o.option_index IS NULL OR a.node_index>=b.node_index
  UNION ALL SELECT 'roles', count(*) FROM users WHERE role='ADMIN' OR password_hash IS NOT NULL
  UNION ALL SELECT 'materials', count(*) FROM teaching_materials WHERE processing_status<>'PENDING' OR size_bytes<=0
)
SELECT * FROM checks WHERE failures<>0;
