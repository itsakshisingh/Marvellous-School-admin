import api from '@/lib/api';

// Admin: Get all results
export const getAllResults = async () => {
  const response = await api.get('/results/all');
  return response.data;
};

// Admin: Get all exams with results/attempts stats
export const getAllExamsWithResults = async () => {
  const response = await api.get('/results/all-exams');
  return response.data;
};

// Admin: Get upcoming results
export const getUpcomingResults = async () => {
  const response = await api.get('/results/upcoming');
  return response.data;
};

// Admin: Get past results
export const getPastResults = async () => {
  const response = await api.get('/results/past');
  return response.data;
};

// Admin: Get result details for an exam
export const getResultDetails = async (examId) => {
  const response = await api.get(`/results/details/${examId}`);
  return response.data;
};

// Admin: Evaluate results for an exam
export const evaluateResults = async (examId) => {
  const response = await api.post('/results/evaluate', { examId });
  return response.data;
};

// Admin: Publish results for an exam
export const publishResults = async (examId) => {
  const response = await api.put(`/results/publish/${examId}`);
  return response.data;
};

// Admin: Recalculate results
export const recalculateResults = async (examId) => {
  const response = await api.post('/results/recalculate', { examId });
  return response.data;
};

// Admin: Get analytics
export const getAnalytics = async () => {
  const response = await api.get('/results/analytics');
  return response.data;
};

// Admin: Get admin result list
export const getAdminResultList = async (examId) => {
  const response = await api.get('/results/admin', {
    params: { examId }
  });
  return response.data;
};

// Student: Get my result for an exam
export const getMyResult = async (examId) => {
  const response = await api.get(`/results/my/${examId}`);
  return response.data;
};

// Get leaderboard for an exam
export const getLeaderboard = async (examId) => {
  const response = await api.get(`/results/leaderboard/${examId}`);
  return response.data;
};

// Admin: Announce result (schedule result release)
export const announceResult = async (examId, resultPublishDate, resultAnnouncedDate) => {
  const response = await api.post('/results/announce', {
    examId,
    resultPublishDate,
    resultAnnouncedDate
  });
  return response.data;
};

// Admin: Upload result file (Excel/PDF)
export const uploadResultFile = async (examId, file, fileType) => {
  const formData = new FormData();
  formData.append('resultFile', file);
  formData.append('examId', examId);
  formData.append('fileType', fileType);

  const response = await api.post('/results/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

// Admin: Manually add/update single result
export const manualAddResult = async (resultData) => {
  const response = await api.post('/results/manual', resultData);
  return response.data;
};

// Admin: Get results by exam (for result management)
export const getResultsByExam = async (examId) => {
  const response = await api.get(`/results/exam/${examId}`);
  return response.data;
};
