import { useEffect, useState } from "react";
import { Plus, Settings, Search, Edit, Trash2, Calendar, Eye, CheckCircle, XCircle, Clock, FileText, Upload, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as examAPI from "@/api/exam.api";
import * as categoryAPI from "@/api/category.api";
import * as subCategoryAPI from "@/api/subCategory.api";
import * as subjectAPI from "@/api/subject.api";
import * as resultAPI from "@/api/result.api";
import * as classAPI from "@/api/class.api";
import * as batchAPI from "@/api/batch.api";
import * as levelAPI from "@/api/level.api";
import { useNavigate } from "react-router-dom";
import RichTextEditor from "@/components/RichTextEditor/RichTextEditor";
import "./Exams.css";

const formatDateTime = (date) => {
  if (!date) return "Not Scheduled";
  try {
    // Parse the UTC date from database
    const d = new Date(date);

    // Check if the date is valid
    if (isNaN(d.getTime())) {
      console.error('Invalid date:', date);
      return "Invalid Date";
    }

    // Format in Indian timezone - this will show the exact local time
    const options = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata'
    };

    const formatted = d.toLocaleString('en-IN', options);

    // Debug log to track conversion
    console.log(`UTC from DB: ${date} -> IST Display: ${formatted}`);

    return formatted;
  } catch (error) {
    console.error('Error formatting date:', date, error);
    return "Date Error";
  }
};

export default function Exams() {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [filteredExams, setFilteredExams] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [examResults, setExamResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructions: '',
    category: '',
    subCategory: '',
    subject: '',
    duration: 60,
    totalMarks: 100,
    negativeMarking: 0,
    fee: 0,
    minAge: '',
    maxAge: '',
    allowedClasses: [],
    batches: [],
    level: '',
    isCommonExam: false,
    levelsEnabled: false,
    totalLevels: 1,
    isMock: false,
    maxAttempts: 1,
    showInstantResult: false,
    fullscreenRequired: true,
    tabSwitchLimit: 3,
    cameraRequired: false,
    microphoneRequired: false,
    startTime: '',
    endTime: '',
  });

  const [scheduleData, setScheduleData] = useState({ startTime: '' });
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, scheduled: 0 });

  // Result management state
  const [resultAnnouncement, setResultAnnouncement] = useState({
    resultPublishDate: '',
    resultAnnouncedDate: ''
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('excel');
  const [manualResult, setManualResult] = useState({
    userId: '',
    score: '',
    remarks: '',
    percentage: '',
    grade: '',
    status: 'pending'
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = [...exams];
    
    // Filter out exams with deleted categories, subcategories, or subjects (unless showing history)
    if (!showHistory) {
      filtered = filtered.filter(exam => {
        const hasValidCategory = exam.category?.name || categories.find(cat => cat._id === exam.category);
        const hasValidSubCategory = !exam.subCategory || exam.subCategory?.name || subCategories.find(sub => sub._id === exam.subCategory);
        const hasValidSubject = exam.subject?.name || subjects.find(subj => subj._id === exam.subject);
        
        return hasValidCategory && hasValidSubCategory && hasValidSubject;
      });
    }
    
    if (searchTerm) {
      filtered = filtered.filter(exam =>
        exam.title?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter) {
      filtered = filtered.filter(exam => exam.status === statusFilter);
    }
    if (categoryFilter) {
      filtered = filtered.filter(exam => exam.category?._id === categoryFilter);
    }
    setFilteredExams(filtered);
  }, [exams, searchTerm, statusFilter, categoryFilter, categories, subCategories, subjects, showHistory]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [examsData, categoriesData, subCategoriesData, subjectsData, classesData, batchesData, levelsData] = await Promise.all([
        examAPI.getAllExams(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
        classAPI.getAllClasses(),
        batchAPI.getAllBatches(),
        levelAPI.getAllLevels(),
      ]);

      setExams(examsData || []);
      setCategories(categoriesData || []);
      setSubCategories(subCategoriesData || []);
      setSubjects(subjectsData || []);
      setClasses(classesData || []);
      setBatches(batchesData || []);
      setLevels(levelsData || []);

      // Debug: Check the actual time data from database
      if (examsData && examsData.length > 0) {
        console.log('=== EXAM TIME DEBUG ===');
        examsData.forEach((exam, index) => {
          if (exam.startTime) {
            console.log(`Exam ${index + 1}: ${exam.title}`);
            console.log('  Raw startTime from DB:', exam.startTime);
            console.log('  Formatted Time:', formatDateTime(exam.startTime));
            console.log('  Date object:', new Date(exam.startTime));
          }
        });
        console.log('=== END DEBUG ===');
      }

      const total = examsData?.length || 0;
      const published = examsData?.filter(e => e.isPublished).length || 0;
      const draft = examsData?.filter(e => e.status === 'draft').length || 0;
      const scheduled = examsData?.filter(e => e.status === 'scheduled').length || 0;
      setStats({ total, published, draft, scheduled });
    } catch (error) {
      console.error('Failed to fetch data:', error);
      alert('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setSelectedExam(null);
    setFormData({
      title: '', description: '', instructions: '', category: '', subCategory: '', subject: '',
      duration: 60, totalMarks: 100, negativeMarking: 0, fee: 0,
      minAge: '', maxAge: '', allowedClasses: [], batches: [], level: '', isCommonExam: false,
      levelsEnabled: false, totalLevels: 1, isMock: false, maxAttempts: 1,
      showInstantResult: false, fullscreenRequired: true, tabSwitchLimit: 3,
      cameraRequired: false, microphoneRequired: false,
      startTime: '', endTime: '',
    });
    setShowCreateModal(true);
  };


  const convertToLocalDateTime = (utcDate) => {
    if (!utcDate) return '';
    const date = new Date(utcDate);
    const localISOString = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString();
    return localISOString.slice(0, 16);
  };

  const handleEdit = (exam) => {
    setSelectedExam(exam);
    setFormData({
      title: exam.title || '',
      description: exam.description || '',
      instructions: exam.instructions || '',
      category: exam.category?._id || '',
      subCategory: exam.subCategory?._id || '',
      subject: exam.subject?._id || '',
      duration: exam.duration || 60,
      totalMarks: exam.totalMarks || 100,
      negativeMarking: exam.negativeMarking || 0,
      fee: exam.fee || 0,
      levelsEnabled: exam.levelsEnabled || false,
      totalLevels: exam.totalLevels || 1,
      isMock: exam.isMock || false,
      maxAttempts: exam.maxAttempts || 1,
      showInstantResult: exam.showInstantResult || false,
      fullscreenRequired: exam.fullscreenRequired ?? true,
      tabSwitchLimit: exam.tabSwitchLimit || 3,
      cameraRequired: exam.cameraRequired || false,
      microphoneRequired: exam.microphoneRequired || false,
      startTime: convertToLocalDateTime(exam.startTime),
      endTime: convertToLocalDateTime(exam.endTime),
    });
    setShowEditModal(true);
  };


  const handleSchedule = (exam) => {
    setSelectedExam(exam);

    // Convert UTC time from database back to local datetime-local format
    let localStartTime = '';
    if (exam.startTime) {
      const utcDate = new Date(exam.startTime);
      // Convert to local timezone and format for datetime-local input
      const localISOString = new Date(utcDate.getTime() - (utcDate.getTimezoneOffset() * 60000)).toISOString();
      localStartTime = localISOString.slice(0, 16); // Remove seconds and timezone part

      console.log('=== EDIT SCHEDULE DEBUG ===');
      console.log('UTC from DB:', exam.startTime);
      console.log('UTC Date object:', utcDate);
      console.log('Local datetime-local format:', localStartTime);
    }

    setScheduleData({
      startTime: localStartTime,
    });
    setShowScheduleModal(true);
  };

  const handleDelete = async (examId) => {
    if (!confirm('Delete this exam?')) return;
    try {
      await examAPI.deleteExam(examId);
      alert('Exam deleted!');
      fetchData();
    } catch (error) {
      console.error('Failed to delete exam:', error);
      alert('Failed to delete exam');
    }
  };

  const togglePublish = async (exam) => {
    const action = exam.isPublished ? 'unpublish' : 'publish';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} this exam?`)) return;

    try {
      if (exam.isPublished) {
        await examAPI.unpublishExam(exam._id);
      } else {
        await examAPI.publishExam(exam._id);
      }
      alert(`Exam ${action}ed successfully!`);
      fetchData();
    } catch (err) {
      const errorMessage = err.response?.data?.message || `Failed to ${action} exam`;
      alert(errorMessage);

      // If it's a levels issue, offer direct navigation
      if (errorMessage.includes('level') && !exam.isPublished) {
        if (confirm('Would you like to go to Exam Levels page to create levels for this exam?')) {
          navigate(`/admin/exam-levels?examId=${exam._id}`);
        }
      }
    }
  };

  const handleSubmitCreate = async (e) => {
    e.preventDefault();
    try {
      // Prepare data with properly formatted times
      const dataToSend = {
        ...formData,
        startTime: formData.startTime ? new Date(formData.startTime).toISOString() : undefined,
        endTime: formData.endTime ? new Date(formData.endTime).toISOString() : undefined,
        // Convert empty strings to undefined for optional fields
        minAge: formData.minAge ? parseInt(formData.minAge) : undefined,
        maxAge: formData.maxAge ? parseInt(formData.maxAge) : undefined,
        level: formData.level || undefined,
      };

      // If common exam, remove class/batch/subcategory restrictions
      if (dataToSend.isCommonExam) {
        delete dataToSend.allowedClasses;
        delete dataToSend.batches;
        delete dataToSend.subCategory;
      } else {
        // Only send arrays if they have values
        if (dataToSend.allowedClasses?.length === 0) delete dataToSend.allowedClasses;
        if (dataToSend.batches?.length === 0) delete dataToSend.batches;
      }

      // Remove undefined values
      Object.keys(dataToSend).forEach(key =>
        dataToSend[key] === undefined && delete dataToSend[key]
      );

      console.log('Creating exam with data:', dataToSend);
      await examAPI.createExam(dataToSend);
      alert('Exam created!');
      setShowCreateModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to create exam:', error);
      alert(error.response?.data?.message || 'Failed to create exam');
    }
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    try {
      // Prepare data with properly formatted times
      const dataToSend = {
        ...formData,
        startTime: formData.startTime ? new Date(formData.startTime).toISOString() : undefined,
        endTime: formData.endTime ? new Date(formData.endTime).toISOString() : undefined,
      };

      // Remove undefined values
      Object.keys(dataToSend).forEach(key =>
        dataToSend[key] === undefined && delete dataToSend[key]
      );

      await examAPI.updateExam(selectedExam._id, dataToSend);
      alert('Exam updated!');
      setShowEditModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to update exam:', error);
      alert(error.response?.data?.message || 'Failed to update exam');
    }
  };

  const handleSubmitSchedule = async (e) => {
    e.preventDefault();
    try {
      // Convert local datetime-local input to proper ISO string
      const localDateTime = scheduleData.startTime;

      // Create date object from datetime-local value (this is in user's timezone)
      const localDate = new Date(localDateTime);

      // Convert to UTC ISO string for backend storage
      const utcStartTime = localDate.toISOString();

      console.log('=== SCHEDULE DEBUG ===');
      console.log('User input (datetime-local):', localDateTime);
      console.log('Local Date object:', localDate);
      console.log('UTC for backend:', utcStartTime);
      console.log('Expected display after save:', formatDateTime(utcStartTime));

      await examAPI.scheduleExam(selectedExam._id, {
        startTime: utcStartTime
      });

      alert('Exam scheduled!');
      setShowScheduleModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to schedule exam:', error);
      alert('Failed to schedule exam');
    }
  };

  const toggleLevels = async (exam) => {
    const action = exam.levelsEnabled ? 'disable' : 'enable';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} levels for this exam?`)) return;

    try {
      await examAPI.updateExam(exam._id, {
        levelsEnabled: !exam.levelsEnabled,
        totalLevels: exam.levelsEnabled ? 1 : exam.totalLevels || 2
      });
      alert(`Exam levels ${action}d successfully!`);
      fetchData();
    } catch (error) {
      console.error('Failed to toggle levels:', error);
      alert(`Failed to ${action} levels`);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleManageResult = async (exam) => {
    try {
      setSelectedExam(exam);
      setLoadingResults(true);
      setShowResultModal(true);

      const data = await resultAPI.getResultsByExam(exam._id);
      setExamResults(data);

      // Pre-fill announcement dates if available
      if (data.exam?.resultPublishTime) {
        setResultAnnouncement({
          resultPublishDate: new Date(data.exam.resultPublishTime).toISOString().slice(0, 16),
          resultAnnouncedDate: new Date().toISOString().slice(0, 16)
        });
      }
    } catch (error) {
      console.error('Failed to fetch exam results:', error);
      alert('Failed to load exam results');
    } finally {
      setLoadingResults(false);
    }
  };

  const handleAnnounceResult = async () => {
    if (!resultAnnouncement.resultPublishDate) {
      alert('Please select result publish date');
      return;
    }

    try {
      await resultAPI.announceResult(
        selectedExam._id,
        new Date(resultAnnouncement.resultPublishDate).toISOString(),
        new Date(resultAnnouncement.resultAnnouncedDate || new Date()).toISOString()
      );
      alert('Result announcement scheduled successfully!');
      handleManageResult(selectedExam);
    } catch (error) {
      console.error('Failed to announce result:', error);
      alert('Failed to announce result');
    }
  };

  const handleUploadFile = async () => {
    if (!selectedFile) {
      alert('Please select a file');
      return;
    }

    try {
      await resultAPI.uploadResultFile(selectedExam._id, selectedFile, fileType);
      alert('Result file uploaded successfully!');
      setSelectedFile(null);
      handleManageResult(selectedExam);
    } catch (error) {
      console.error('Failed to upload result file:', error);
      alert('Failed to upload result file');
    }
  };

  const handleManualResultSubmit = async () => {
    if (!manualResult.userId || manualResult.score === '') {
      alert('Please fill userId and score');
      return;
    }

    try {
      await resultAPI.manualAddResult({
        examId: selectedExam._id,
        ...manualResult,
        score: parseInt(manualResult.score),
        percentage: manualResult.percentage ? parseFloat(manualResult.percentage) : undefined
      });
      alert('Result added/updated successfully!');
      setManualResult({
        userId: '', score: '', remarks: '', percentage: '', grade: '', status: 'pending'
      });
      handleManageResult(selectedExam);
    } catch (error) {
      console.error('Failed to add/update result:', error);
      alert('Failed to add/update result');
    }
  };

  const handleEvaluateResults = async () => {
    if (!confirm('Evaluate results for this exam? This will auto-calculate scores based on answer key.')) return;

    try {
      await resultAPI.evaluateResults(selectedExam._id);
      alert('Results evaluated successfully!');
      handleManageResult(selectedExam);
    } catch (error) {
      console.error('Failed to evaluate results:', error);
      alert('Failed to evaluate results');
    }
  };

  const handlePublishResults = async () => {
    if (!confirm('Publish results for this exam? Students will be able to see their results.')) return;

    try {
      await resultAPI.publishResults(selectedExam._id);
      alert('Results published successfully!');
      handleManageResult(selectedExam);
    } catch (error) {
      console.error('Failed to publish results:', error);
      alert('Failed to publish results');
    }
  };

  if (loading) {
    return <div className="exams-page"><div className="loading-state">Loading exams...</div></div>;
  }

  return (
    <div className="exams-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Exams Management</h1>
          <p className="page-description">Create and manage exams with levels</p>
        </div>
        <div className="header-actions">
          <Button onClick={handleAddNew} className="btn-primary">
            <Plus size={18} /> Create Exam
          </Button>
          <Button onClick={() => navigate('/admin/exam-levels')} variant="outline" className="btn-outline">
            <Settings size={18} /> Manage All Levels
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Exams</div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="text-green-600 stat-value">{stats.published}</div>
            <div className="stat-label">Published</div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="text-yellow-600 stat-value">{stats.scheduled}</div>
            <div className="stat-label">Scheduled</div>
          </CardContent>
        </Card>
        <Card className="stat-card">
          <CardContent className="pt-6">
            <div className="text-gray-600 stat-value">{stats.draft}</div>
            <div className="stat-label">Draft</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="filters-container">
            <div className="search-box">
              <Search size={18} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search exams..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>
            <div className="filter-selects">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filter-select">
                <option value="">All Status</option>
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="filter-select">
                <option value="">All Categories</option>
                {categories.map(cat => (<option key={cat._id} value={cat._id}>{cat.name}</option>))}
              </select>
              <Button 
                onClick={() => setShowHistory(!showHistory)} 
                variant={showHistory ? "default" : "outline"}
                className={showHistory ? "bg-orange-600 hover:bg-orange-700 text-white" : ""}
                style={{ whiteSpace: 'nowrap' }}
              >
                {showHistory ? '👁️ Showing All' : '📜 See History'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Duration</th>
                  <th>Levels</th>
                  <th>Status</th>
                  <th>Scheduled</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan="6">No exams found. Create your first exam!</td>
                  </tr>
                ) : (
                  filteredExams.map(exam => (
                    <tr key={exam._id}>
                      <td>
                        <div className="exam-title-cell">
                          <div className="font-semibold">{exam.title}</div>
                          {exam.isMock && <Badge variant="outline">Mock</Badge>}
                        </div>
                      </td>
                      <td>{exam.duration} min</td>
                      <td>
                        {exam.levelsEnabled ? (
                          <Badge variant="outline" className="text-blue-600 bg-blue-50">
                            {exam.actualLevels || 0}/{exam.totalLevels} Level{exam.totalLevels > 1 ? 's' : ''}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Single</Badge>
                        )}
                      </td>
                      <td><Badge>{exam.isPublished ? 'Published' : 'Draft'}</Badge></td>
                      <td className="text-sm">{formatDateTime(exam.startTime)}</td>
                      <td>
                        <div className="action-buttons">
                          {/* See Details Button */}
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={() => navigate(`/admin/exams/${exam._id}`)} 
                            title="See Details" 
                            className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700"
                          >
                            <FileText size={14} />
                            <span className="text-xs">Details</span>
                          </Button>

                          {/* Schedule Button */}
                          <Button size="sm" variant="ghost" onClick={() => handleSchedule(exam)} title="Schedule" className="flex items-center gap-1">
                            <Calendar size={14} />
                            <span className="text-xs">Schedule</span>
                          </Button>

                          {/* Level Enable/Disable Toggle */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleLevels(exam)}
                            title={exam.levelsEnabled ? 'Disable Levels' : 'Enable Levels'}
                            className={`flex items-center gap-1 ${exam.levelsEnabled ? 'text-blue-600' : 'text-gray-600'}`}
                          >
                            <Settings size={14} />
                            <span className="text-xs">{exam.levelsEnabled ? 'Levels On' : 'Levels Off'}</span>
                          </Button>

                          {/* Manage Levels (only when levels enabled) */}
                          {exam.levelsEnabled && (
                            <Button size="sm" variant="outline" onClick={() => navigate(`/admin/exam-levels?examId=${exam._id}`)} title="Manage Levels" className="flex items-center gap-1">
                              <Eye size={14} className="text-indigo-600" />
                              <span className="text-xs">Manage</span>
                            </Button>
                          )}

                          {/* Publish/Unpublish Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => togglePublish(exam)}
                            title={
                              exam.isPublished
                                ? 'Unpublish'
                                : exam.levelsEnabled && (!exam.actualLevels || exam.actualLevels < exam.totalLevels)
                                  ? 'Cannot publish - Missing levels'
                                  : 'Publish'
                            }
                            className={`flex items-center gap-1 ${exam.isPublished
                              ? 'text-yellow-600'
                              : exam.levelsEnabled && (!exam.actualLevels || exam.actualLevels < exam.totalLevels)
                                ? 'text-orange-600'
                                : 'text-green-600'
                              }`}
                          >
                            {exam.isPublished ? (
                              <>
                                <XCircle size={14} />
                                <span className="text-xs">Unpublish</span>
                              </>
                            ) : exam.levelsEnabled && (!exam.actualLevels || exam.actualLevels < exam.totalLevels) ? (
                              <>
                                <Clock size={14} />
                                <span className="text-xs">Pending</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle size={14} />
                                <span className="text-xs">Publish</span>
                              </>
                            )}
                          </Button>

                          {/* Delete Button */}
                          <Button size="sm" variant="ghost" onClick={() => handleDelete(exam._id)} title="Delete" className="flex items-center gap-1 text-red-600">
                            <Trash2 size={14} />
                            <span className="text-xs">Delete</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" style={{ maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10, borderBottom: '1px solid #e5e7eb' }}>
              <h2 className="modal-title">Create New Exam</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitCreate} className="modal-body" style={{ padding: '24px' }}>
              {/* Basic Information Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  📝 Basic Information
                </h3>
                <div className="form-grid">
                  <div className="col-span-2 form-group">
                    <label className="form-label">Title *</label>
                    <input type="text" name="title" value={formData.title} onChange={handleFormChange} className="form-input" required placeholder="Enter exam title" />
                  </div>
                  <div className="col-span-2 form-group">
                    <label className="form-label">Description</label>
                    <textarea name="description" value={formData.description} onChange={handleFormChange} className="form-input" rows="3" placeholder="Brief description of the exam" />
                  </div>
                </div>
              </div>

              {/* Exam Instructions Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  📋 Exam Instructions
                </h3>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '14px', fontWeight: '500', marginBottom: '8px', display: 'block' }}>
                    Instructions for Students
                  </label>
                  <RichTextEditor
                    value={formData.instructions}
                    onChange={(value) => setFormData({ ...formData, instructions: value })}
                    placeholder="Enter detailed exam instructions here...

Example:
General Instructions:
• Please read all instructions carefully before starting
• Total duration: [X] minutes
• Total marks: [X]

Personal Belongings:
• Calculators are allowed
• Mobile phones must be switched off

Examination Rules:
• Do not leave the examination hall without permission
• Maintain silence during the exam"
                    minHeight="300px"
                  />
                  <p className="text-xs text-gray-500 mt-2" style={{ fontStyle: 'italic' }}>
                    💡 Use the toolbar above to format text (bold, italic, lists, colors, etc.). These instructions will be displayed to students before they start the exam.
                  </p>
                </div>
              </div>

              {/* Category & Subject Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  📚 Category & Subject
                </h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select name="category" value={formData.category} onChange={handleFormChange} className="form-input" required>
                      <option value="">Select Category</option>
                      {categories.map(cat => (<option key={cat._id} value={cat._id}>{cat.name}</option>))}
                    </select>
                  </div>
                  {!formData.isCommonExam && (
                    <div className="form-group">
                      <label className="form-label">Sub-Category</label>
                      <select name="subCategory" value={formData.subCategory} onChange={handleFormChange} className="form-input">
                        <option value="">Select Sub-Category</option>
                        {subCategories.map(sub => (<option key={sub._id} value={sub._id}>{sub.name}</option>))}
                      </select>
                    </div>
                  )}
                  <div className="form-group">
                    <label className="form-label">Subject *</label>
                    <select name="subject" value={formData.subject} onChange={handleFormChange} className="form-input" required>
                      <option value="">Select Subject</option>
                      {subjects.map(subj => (<option key={subj._id} value={subj._id}>{subj.name}</option>))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Exam Configuration Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  ⚙️ Exam Configuration
                </h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Duration (min) *</label>
                    <input type="number" name="duration" value={formData.duration} onChange={handleFormChange} className="form-input" min="1" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Marks</label>
                    <input type="number" name="totalMarks" value={formData.totalMarks} onChange={handleFormChange} className="form-input" min="0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Negative Marking</label>
                    <input type="number" name="negativeMarking" value={formData.negativeMarking} onChange={handleFormChange} className="form-input" min="0" step="0.25" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Fee</label>
                    <input type="number" name="fee" value={formData.fee} onChange={handleFormChange} className="form-input" min="0" />
                  </div>
                </div>
              </div>

              {/* Eligibility Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  👥 Eligibility Criteria
                </h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Min Age</label>
                    <input type="number" name="minAge" value={formData.minAge} onChange={handleFormChange} className="form-input" min="1" max="100" placeholder="e.g., 12" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Age</label>
                    <input type="number" name="maxAge" value={formData.maxAge} onChange={handleFormChange} className="form-input" min="1" max="100" placeholder="e.g., 18" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Level</label>
                    <select name="level" value={formData.level} onChange={handleFormChange} className="form-input">
                      <option value="">Select Level</option>
                      {levels.map(lvl => (<option key={lvl._id} value={lvl._id}>{lvl.name}</option>))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input type="checkbox" name="isCommonExam" checked={formData.isCommonExam} onChange={handleFormChange} />
                      <span>Common Exam (Visible to All)</span>
                    </label>
                  </div>
                  
                  {!formData.isCommonExam && (
                    <>
                      <div className="col-span-2 form-group">
                        <label className="form-label">Allowed Classes (Select Multiple)</label>
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {classes.map(cls => (
                            <label key={cls._id} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.allowedClasses.includes(cls._id)}
                                onChange={(e) => {
                                  const newClasses = e.target.checked
                                    ? [...formData.allowedClasses, cls._id]
                                    : formData.allowedClasses.filter(id => id !== cls._id);
                                  setFormData({ ...formData, allowedClasses: newClasses });
                                }}
                                className="rounded"
                              />
                              <span className="text-sm">{cls.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      
                      <div className="col-span-2 form-group">
                        <label className="form-label">Batches (Select Multiple)</label>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          {batches.map(batch => (
                            <label key={batch._id} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.batches.includes(batch._id)}
                                onChange={(e) => {
                                  const newBatches = e.target.checked
                                    ? [...formData.batches, batch._id]
                                    : formData.batches.filter(id => id !== batch._id);
                                  setFormData({ ...formData, batches: newBatches });
                                }}
                                className="rounded"
                              />
                              <span className="text-sm">{batch.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Scheduling Section */}
              <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  📅 Scheduling
                </h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Portal Start Time</label>
                    <input
                      type="datetime-local"
                      name="startTime"
                      value={formData.startTime}
                      onChange={handleFormChange}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Portal End Time</label>
                    <input
                      type="datetime-local"
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleFormChange}
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              {/* Advanced Settings Section */}
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#374151', marginBottom: '16px', paddingBottom: '8px', borderBottom: '2px solid #8b5cf6' }}>
                  🔧 Advanced Settings
                </h3>
                <div className="col-span-2 form-group">
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input type="checkbox" name="levelsEnabled" checked={formData.levelsEnabled} onChange={handleFormChange} />
                      <span>Enable Levels</span>
                    </label>
                    {formData.levelsEnabled && (
                      <input type="number" name="totalLevels" value={formData.totalLevels} onChange={handleFormChange} className="w-24 form-input" min="1" placeholder="# Levels" />
                    )}
                    <label className="checkbox-label">
                      <input type="checkbox" name="isMock" checked={formData.isMock} onChange={handleFormChange} />
                      <span>Mock Test</span>
                    </label>
                    {!formData.isMock && (
                      <div className="flex items-center gap-2">
                        <label className="text-sm">Allowed Attempts:</label>
                        <input
                          type="number"
                          name="maxAttempts"
                          value={formData.maxAttempts}
                          onChange={handleFormChange}
                          className="w-20 form-input"
                          min="1"
                          placeholder="1"
                        />
                      </div>
                    )}
                    <label className="checkbox-label">
                      <input type="checkbox" name="fullscreenRequired" checked={formData.fullscreenRequired} onChange={handleFormChange} />
                      <span>Fullscreen</span>
                    </label>
                    <label className="checkbox-label">
                      <input type="checkbox" name="cameraRequired" checked={formData.cameraRequired} onChange={handleFormChange} />
                      <span>📷 Camera Required</span>
                    </label>
                    <label className="checkbox-label">
                      <input type="checkbox" name="microphoneRequired" checked={formData.microphoneRequired} onChange={handleFormChange} />
                      <span>🎤 Microphone Required</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ position: 'sticky', bottom: 0, backgroundColor: 'white', padding: '16px 0', borderTop: '1px solid #e5e7eb', marginTop: '24px' }}>
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Create Exam</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Exam</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitEdit} className="modal-body">
              <div className="form-grid">
                <div className="col-span-2 form-group">
                  <label className="form-label">Title *</label>
                  <input type="text" name="title" value={formData.title} onChange={handleFormChange} className="form-input" required />
                </div>
                <div className="col-span-2 form-group">
                  <label className="form-label">Description</label>
                  <textarea name="description" value={formData.description} onChange={handleFormChange} className="form-input" rows="3" />
                </div>
                <div className="col-span-2 form-group">
                  <label className="form-label">Exam Instructions</label>
                  <RichTextEditor
                    value={formData.instructions}
                    onChange={(value) => setFormData({ ...formData, instructions: value })}
                    placeholder="Enter exam instructions..."
                    minHeight="250px"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (min) *</label>
                  <input type="number" name="duration" value={formData.duration} onChange={handleFormChange} className="form-input" min="1" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Marks</label>
                  <input type="number" name="totalMarks" value={formData.totalMarks} onChange={handleFormChange} className="form-input" min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Portal Start Time</label>
                  <input
                    type="datetime-local"
                    name="startTime"
                    value={formData.startTime}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Portal End Time</label>
                  <input
                    type="datetime-local"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="col-span-2 form-group">
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input type="checkbox" name="levelsEnabled" checked={formData.levelsEnabled} onChange={handleFormChange} disabled />
                      <span>Levels (Cannot change)</span>
                    </label>
                    <label className="checkbox-label">
                      <input type="checkbox" name="isMock" checked={formData.isMock} onChange={handleFormChange} />
                      <span>Mock Test</span>
                    </label>
                    {!formData.isMock && (
                      <div className="flex items-center gap-2">
                        <label className="text-sm">Allowed Attempts:</label>
                        <input
                          type="number"
                          name="maxAttempts"
                          value={formData.maxAttempts}
                          onChange={handleFormChange}
                          className="w-20 form-input"
                          min="1"
                          placeholder="1"
                        />
                      </div>
                    )}
                    <label className="checkbox-label">
                      <input type="checkbox" name="cameraRequired" checked={formData.cameraRequired} onChange={handleFormChange} />
                      <span>📷 Camera Required</span>
                    </label>
                    <label className="checkbox-label">
                      <input type="checkbox" name="microphoneRequired" checked={formData.microphoneRequired} onChange={handleFormChange} />
                      <span>🎤 Microphone Required</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Update</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && selectedExam && (
        <div className="modal-overlay" onClick={() => setShowScheduleModal(false)}>
          <div className="modal-content modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Schedule Exam</h2>
              <button onClick={() => setShowScheduleModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitSchedule} className="modal-body">
              <div className="form-group">
                <label className="form-label">Exam: {selectedExam.title}</label>
              </div>
              <div className="form-group">
                <label className="form-label">Start Time *</label>
                <input
                  type="datetime-local"
                  value={scheduleData.startTime}
                  onChange={(e) => setScheduleData({ startTime: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div className="alert-info">
                <Clock size={16} />
                <span>End time auto-calculated from duration ({selectedExam.duration} min)</span>
              </div>
              <div className="modal-footer">
                <Button type="button" variant="outline" onClick={() => setShowScheduleModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Schedule</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Result Management Modal */}
      {showResultModal && selectedExam && (
        <div className="modal-overlay" onClick={() => setShowResultModal(false)}>
          <div className="modal-content" style={{ maxWidth: '900px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Manage Results - {selectedExam.title}</h2>
              <button onClick={() => setShowResultModal(false)} className="modal-close">×</button>
            </div>

            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              {loadingResults ? (
                <div className="py-8 text-center">Loading results...</div>
              ) : (
                <>
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <Card>
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold">{examResults?.totalResults || 0}</div>
                        <div className="text-sm text-gray-600">Total Results</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold">{examResults?.totalAttempts || 0}</div>
                        <div className="text-sm text-gray-600">Total Attempts</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-4">
                        <div className="text-2xl font-bold">
                          {examResults?.results?.filter(r => r.status === 'published').length || 0}
                        </div>
                        <div className="text-sm text-gray-600">Published</div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Result Announcement Section */}
                  <Card className="mb-6">
                    <CardContent className="pt-4">
                      <h3 className="mb-4 text-lg font-semibold">📅 Announce Result Date</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="form-label">Result Publish Date *</label>
                          <input
                            type="datetime-local"
                            value={resultAnnouncement.resultPublishDate}
                            onChange={(e) => setResultAnnouncement(prev => ({
                              ...prev,
                              resultPublishDate: e.target.value
                            }))}
                            className="form-input"
                          />
                        </div>
                        <div>
                          <label className="form-label">Announced Date</label>
                          <input
                            type="datetime-local"
                            value={resultAnnouncement.resultAnnouncedDate}
                            onChange={(e) => setResultAnnouncement(prev => ({
                              ...prev,
                              resultAnnouncedDate: e.target.value
                            }))}
                            className="form-input"
                          />
                        </div>
                      </div>
                      <Button onClick={handleAnnounceResult} className="mt-3" size="sm">
                        <Clock size={16} className="mr-2" />
                        Schedule Result Announcement
                      </Button>
                    </CardContent>
                  </Card>

                  {/* File Upload Section */}
                  <Card className="mb-6">
                    <CardContent className="pt-4">
                      <h3 className="mb-4 text-lg font-semibold">📄 Upload Result File (Excel/PDF)</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="form-label">Select File Type</label>
                          <select
                            value={fileType}
                            onChange={(e) => setFileType(e.target.value)}
                            className="form-input"
                          >
                            <option value="excel">Excel (.xlsx, .xls)</option>
                            <option value="pdf">PDF (.pdf)</option>
                          </select>
                        </div>
                        <div>
                          <label className="form-label">Choose File</label>
                          <input
                            type="file"
                            accept={fileType === 'excel' ? '.xlsx,.xls' : '.pdf'}
                            onChange={(e) => setSelectedFile(e.target.files[0])}
                            className="form-input"
                          />
                        </div>
                      </div>
                      {selectedFile && (
                        <div className="mt-2 text-sm text-gray-600">
                          Selected: {selectedFile.name}
                        </div>
                      )}
                      <Button onClick={handleUploadFile} className="mt-3" size="sm" variant="outline">
                        <Upload size={16} className="mr-2" />
                        Upload Result File
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Manual Result Entry Section */}
                  <Card className="mb-6">
                    <CardContent className="pt-4">
                      <h3 className="mb-4 text-lg font-semibold">✏️ Manually Add/Update Result</h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="form-label">Student ID *</label>
                          <input
                            type="text"
                            value={manualResult.userId}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              userId: e.target.value
                            }))}
                            placeholder="Student User ID"
                            className="form-input"
                          />
                        </div>
                        <div>
                          <label className="form-label">Score *</label>
                          <input
                            type="number"
                            value={manualResult.score}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              score: e.target.value
                            }))}
                            placeholder="Score"
                            className="form-input"
                          />
                        </div>
                        <div>
                          <label className="form-label">Percentage</label>
                          <input
                            type="number"
                            value={manualResult.percentage}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              percentage: e.target.value
                            }))}
                            placeholder="Percentage"
                            className="form-input"
                            step="0.01"
                          />
                        </div>
                        <div>
                          <label className="form-label">Grade</label>
                          <input
                            type="text"
                            value={manualResult.grade}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              grade: e.target.value
                            }))}
                            placeholder="A+, B, C..."
                            className="form-input"
                          />
                        </div>
                        <div>
                          <label className="form-label">Status</label>
                          <select
                            value={manualResult.status}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              status: e.target.value
                            }))}
                            className="form-input"
                          >
                            <option value="pending">Pending</option>
                            <option value="published">Published</option>
                          </select>
                        </div>
                        <div className="col-span-3">
                          <label className="form-label">Remarks</label>
                          <input
                            type="text"
                            value={manualResult.remarks}
                            onChange={(e) => setManualResult(prev => ({
                              ...prev,
                              remarks: e.target.value
                            }))}
                            placeholder="Optional remarks"
                            className="form-input"
                          />
                        </div>
                      </div>
                      <Button onClick={handleManualResultSubmit} className="mt-3" size="sm">
                        <Save size={16} className="mr-2" />
                        Add/Update Result
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Quick Actions */}
                  <Card className="mb-6">
                    <CardContent className="pt-4">
                      <h3 className="mb-4 text-lg font-semibold">⚡ Quick Actions</h3>
                      <div className="flex gap-3">
                        <Button onClick={handleEvaluateResults} variant="outline" size="sm">
                          Evaluate Results (Auto-calculate)
                        </Button>
                        <Button onClick={handlePublishResults} size="sm" className="bg-green-600 hover:bg-green-700">
                          Publish All Results
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Results List */}
                  <Card>
                    <CardContent className="pt-4">
                      <h3 className="mb-4 text-lg font-semibold">Current Results</h3>
                      {examResults?.results?.length > 0 ? (
                        <div className="table-container">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Rank</th>
                                <th>Student</th>
                                <th>Score</th>
                                <th>Percentage</th>
                                <th>Grade</th>
                                <th>Status</th>
                                <th>Remarks</th>
                              </tr>
                            </thead>
                            <tbody>
                              {examResults.results.map((result, idx) => (
                                <tr key={result._id}>
                                  <td>{result.rank || '-'}</td>
                                  <td>
                                    <div className="font-medium">{result.user?.name || 'Unknown'}</div>
                                    <div className="text-sm text-gray-600">{result.user?.email}</div>
                                  </td>
                                  <td className="font-bold">{result.score || 0}</td>
                                  <td>{result.percentage ? `${result.percentage}%` : '-'}</td>
                                  <td>{result.grade || '-'}</td>
                                  <td>
                                    <Badge className={result.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                                      {result.status}
                                    </Badge>
                                  </td>
                                  <td className="text-sm">{result.remarks || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-gray-500">
                          No results found. Evaluate results or add manually.
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            <div className="modal-footer">
              <Button variant="outline" onClick={() => setShowResultModal(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
