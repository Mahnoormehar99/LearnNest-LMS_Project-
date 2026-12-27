// Progress of ONE student in ONE course.
// `assignments`: the course's assignments. `submissions`: that student's submissions.
export const computeCourseProgress = (assignments, submissions, now = new Date()) => {
  const items = assignments
    .slice()
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .map((a) => {
      const sub = submissions.find((s) => s.assignmentId === a.id);
      let status;
      if (sub) status = sub.status; // 'submitted' or 'graded'
      else status = new Date(a.dueDate) < now ? 'overdue' : 'pending';

      return {
        assignmentId: a.id,
        title: a.title,
        dueDate: a.dueDate,
        maxMarks: a.maxMarks,
        status,
        isLate: sub ? sub.isLate : false,
        grade: sub && sub.status === 'graded' ? sub.grade : null,
        feedback: sub && sub.status === 'graded' ? sub.feedback : '',
      };
    });

  const count = (status) => items.filter((i) => i.status === status).length;
  const gradedItems = items.filter((i) => i.status === 'graded');

  const totalAssignments = items.length;
  const gradedCount = gradedItems.length;
  const submittedCount = count('submitted') + gradedCount; // handed in, graded or not
  const marksEarned = gradedItems.reduce((sum, i) => sum + i.grade, 0);
  const marksPossible = gradedItems.reduce((sum, i) => sum + i.maxMarks, 0);

  return {
    totalAssignments,
    submittedCount,
    gradedCount,
    pendingCount: count('pending'),
    overdueCount: count('overdue'),
    completionPercentage: totalAssignments
      ? Math.round((submittedCount / totalAssignments) * 100)
      : 0,
    marksEarned,
    marksPossible,
    averagePercentage: marksPossible
      ? Math.round((marksEarned / marksPossible) * 1000) / 10
      : null, // null = nothing graded yet
    assignments: items,
  };
};

// Combines several course progress objects into one overall summary
export const combineProgress = (list) => {
  const sum = (key) => list.reduce((total, p) => total + p[key], 0);
  const totalAssignments = sum('totalAssignments');
  const submittedCount = sum('submittedCount');
  const marksEarned = sum('marksEarned');
  const marksPossible = sum('marksPossible');

  return {
    totalAssignments,
    submittedCount,
    gradedCount: sum('gradedCount'),
    pendingCount: sum('pendingCount'),
    overdueCount: sum('overdueCount'),
    completionPercentage: totalAssignments
      ? Math.round((submittedCount / totalAssignments) * 100)
      : 0,
    marksEarned,
    marksPossible,
    averagePercentage: marksPossible
      ? Math.round((marksEarned / marksPossible) * 1000) / 10
      : null,
  };
};
