import api from '@/lib/api';

// Dashboard API calls
export const dashboardAPI = {
  // Get Dashboard Stats (users, questions, exams, etc.)
  getStats: async () => {
    try {
      // This will aggregate data from multiple endpoints
      const [usersRes, examsRes, questionsRes, resultsRes] = await Promise.all([
        api.get('/users/list').catch(() => ({ data: [] })),
        api.get('/exams/list').catch(() => ({ data: [] })),
        api.get('/questions/list').catch(() => ({ data: [] })),
        api.get('/results/all').catch(() => ({ data: [] })),
      ]);

      const users = usersRes.data || [];
      const exams = examsRes.data || [];
      const questions = questionsRes.data || [];
      const results = resultsRes.data || [];

      // Calculate stats
      const totalUsers = users.length;
      const activeStudents = users.filter(u => u.role === 'student' && u.isActive).length;
      const totalQuestions = questions.length;
      const approvedQuestions = questions.filter(q => q.status === 'approved').length;
      const pendingReview = questions.filter(q => q.status === 'pending').length;
      const totalExams = exams.length;
      const activeExams = exams.filter(e => e.isPublished).length;

      return {
        stats: {
          needToGrade: {
            value: pendingReview,
            total: totalQuestions,
            percentage: totalQuestions > 0 ? Math.round((pendingReview / totalQuestions) * 100) : 0,
            change: '+4.96%',
          },
          activeStudents: {
            value: activeStudents,
            change: '+6.54%',
          },
          questions: {
            value: approvedQuestions,
            total: totalQuestions,
            change: '+2.96%',
          },
          exams: {
            value: activeExams,
            total: totalExams,
          },
        },
        users,
        exams,
        questions,
        results,
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  },

  // Get Exam Analytics (monthly data from all attempts & exams)
  getExamAnalytics: async () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = {};
    months.forEach(month => {
      monthlyData[month] = { month, value: 0, attempts: 0, exams: 0 };
    });

    try {
      const [attemptsRes, examsRes] = await Promise.all([
        api.get('/exam-attempts/all').catch(() => ({ data: [] })),
        api.get('/exams/list').catch(() => ({ data: [] })),
      ]);

      const attemptsList = Array.isArray(attemptsRes.data)
        ? attemptsRes.data
        : (attemptsRes.data?.attempts || []);

      attemptsList.forEach(attempt => {
        const rawDate = attempt.createdAt || attempt.startedAt || attempt.startTime;
        if (!rawDate) return;
        const date = new Date(rawDate);
        if (isNaN(date.getTime())) return;
        const monthName = months[date.getMonth()];
        if (monthlyData[monthName]) {
          monthlyData[monthName].value += 1;
          monthlyData[monthName].attempts += 1;
        }
      });

      const examsList = Array.isArray(examsRes.data)
        ? examsRes.data
        : (examsRes.data?.exams || []);

      examsList.forEach(exam => {
        const rawDate = exam.createdAt || exam.startTime;
        if (!rawDate) return;
        const date = new Date(rawDate);
        if (isNaN(date.getTime())) return;
        const monthName = months[date.getMonth()];
        if (monthlyData[monthName]) {
          monthlyData[monthName].exams += 1;
        }
      });

      return Object.values(monthlyData);
    } catch (error) {
      console.error('Error fetching exam analytics:', error);
      return Object.values(monthlyData);
    }
  },

  // Get Subject-wise Results
  getSubjectResults: async () => {
    try {
      // Get questions grouped by subject and difficulty
      const response = await api.get('/questions/list');
      const questions = response.data || [];

      // Group by subject
      const subjectMap = {};

      questions.forEach(q => {
        const subject = q.subject?.name || 'Unknown';
        if (!subjectMap[subject]) {
          subjectMap[subject] = {
            name: subject,
            easy: 0,
            medium: 0,
            difficult: 0,
            hard: 0,
          };
        }

        // Count by difficulty
        const difficulty = q.difficulty?.toLowerCase() || 'easy';
        if (difficulty === 'easy') subjectMap[subject].easy += 1;
        else if (difficulty === 'medium') subjectMap[subject].medium += 1;
        else if (difficulty === 'difficult') subjectMap[subject].difficult += 1;
        else if (difficulty === 'hard') subjectMap[subject].hard += 1;
      });

      return Object.values(subjectMap);
    } catch (error) {
      console.error('Error fetching subject results:', error);
      return [];
    }
  },

  // Get Recent Test Results
  getRecentResults: async (limit = 10) => {
    try {
      // Backend has /results/all endpoint, not /results/list
      const response = await api.get('/results/all');
      const results = response.data || [];

      // Return only the limited results
      return results.slice(0, limit);
    } catch (error) {
      console.error('Error fetching recent results:', error);
      return [];
    }
  },

  // Get Exam Attempts (for monitoring)
  getActiveAttempts: async () => {
    try {
      // Use /exam-attempts/all to get all exam attempts
      const response = await api.get('/exam-attempts/all');
      console.log('📊 Active Attempts API Response:', response.data);
      return response.data || [];
    } catch (error) {
      console.error('Error fetching active attempts:', error);
      return [];
    }
  },

  // Get Revenue Data
  getRevenueData: async () => {
    try {
      const response = await api.get('/reports/revenue');
      return response.data;
    } catch (error) {
      console.error('Error fetching revenue data:', error);
      return null;
    }
  },

  // Get Usage Statistics
  getUsageStats: async () => {
    try {
      const response = await api.get('/reports/usage');
      return response.data;
    } catch (error) {
      console.error('Error fetching usage stats:', error);
      return null;
    }
  },

  // Get Categories
  getCategories: async () => {
    try {
      const response = await api.get('/categories/list');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  },

  // Get Subjects
  getSubjects: async () => {
    try {
      const response = await api.get('/subjects/list');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching subjects:', error);
      return [];
    }
  },

  // Get Exam Types
  getExamTypes: async () => {
    try {
      const response = await api.get('/exam-types/list');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching exam types:', error);
      return [];
    }
  },

  // Get User Role Distribution
  getUserDistribution: async () => {
    try {
      const response = await api.get('/users/list');
      const users = response.data || [];

      const distribution = {
        super_admin: users.filter(u => u.role === 'super_admin').length,
        admin: users.filter(u => u.role === 'admin').length,
        teacher: users.filter(u => u.role === 'teacher').length,
        student: users.filter(u => u.role === 'student').length,
        parent: users.filter(u => u.role === 'parent').length,
      };

      return distribution;
    } catch (error) {
      console.error('Error fetching user distribution:', error);
      return { super_admin: 0, admin: 0, teacher: 0, student: 0, parent: 0 };
    }
  },

  // Get Certificates Count
  getCertificatesCount: async () => {
    try {
      // NOTE: Backend doesn't have /certificates route yet
      // Returning 0 for now until backend implements it
      console.log('🎓 Certificates: Backend route not implemented yet');
      return 0;
    } catch (error) {
      console.error('Error fetching certificates count:', error);
      return 0;
    }
  },

  // Get Feedback Summary
  getFeedbackSummary: async () => {
    try {
      const response = await api.get('/feedback/list');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching feedback:', error);
      return [];
    }
  },
};

export default dashboardAPI;
