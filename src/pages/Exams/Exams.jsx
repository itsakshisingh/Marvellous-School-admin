import { useEffect, useState, useMemo } from "react";
import { Plus, Settings, Search, Edit, Trash2, Calendar, Eye, CheckCircle, XCircle, Clock, FileText, Upload, Save, Layers, ChevronDown, ChevronUp, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { hasPermission } from "@/config/permissions";
import * as examAPI from "@/api/exam.api";
import * as examLevelAPI from "@/api/examLevel.api";
import * as categoryAPI from "@/api/category.api";
import * as subCategoryAPI from "@/api/subCategory.api";
import * as subjectAPI from "@/api/subject.api";
import * as resultAPI from "@/api/result.api";
import * as classAPI from "@/api/class.api";
import * as batchAPI from "@/api/batch.api";
import * as levelAPI from "@/api/level.api";
import * as instructionAPI from "@/api/instruction.api";
import { useNavigate } from "react-router-dom";
import RichTextEditor from "@/components/RichTextEditor/RichTextEditor";
import "./Exams.css";
import "./InstructionTemplate.css";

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

  const currentLoggedInRole = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        return (u.role || '').toLowerCase();
      }
    } catch (_) {}
    return '';
  }, []);

  const currentUserId = useMemo(() => {
    try {
      const uStr = localStorage.getItem('user');
      if (uStr) {
        const u = JSON.parse(uStr);
        if (u._id || u.id) return u._id || u.id;
      }
      const tok = localStorage.getItem('employeeToken') || localStorage.getItem('token');
      if (tok) {
        const payload = JSON.parse(atob(tok.split('.')[1]));
        return payload.id || payload._id || null;
      }
    } catch (_) {}
    return null;
  }, []);

  const canViewExams = useMemo(() => hasPermission(currentLoggedInRole, 'VIEW_EXAMS'), [currentLoggedInRole]);
  const canCreateExam = useMemo(() => hasPermission(currentLoggedInRole, 'CREATE_EXAMS'), [currentLoggedInRole]);
  const canPublishExam = useMemo(() => hasPermission(currentLoggedInRole, 'PUBLISH_EXAMS'), [currentLoggedInRole]);
  const canDeleteExam = useMemo(() => hasPermission(currentLoggedInRole, 'DELETE_EXAMS'), [currentLoggedInRole]);
  const canManageLevels = useMemo(() => hasPermission(currentLoggedInRole, 'VIEW_EXAM_LEVELS'), [currentLoggedInRole]);

  const [exams, setExams] = useState([]);
  const [filteredExams, setFilteredExams] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [levels, setLevels] = useState([]);
  const [instructions, setInstructions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('all'); // 'all' | 'live' | 'upcoming' | 'published' | 'past' | 'draft'
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showHistory, setShowHistory] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const EXAMS_PER_PAGE = 10;

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [examResults, setExamResults] = useState([]);
  const [loadingResults, setLoadingResults] = useState(false);

  // Inline Levels state (for Create & Edit Exam forms)
  const [inlineLevels, setInlineLevels] = useState([]); // [{_id?, name, order, passPercentage, questions:[]}]
  const [originalLevelIds, setOriginalLevelIds] = useState([]);
  const [inlineQuestions, setInlineQuestions] = useState([]); // all available questions
  const [inlineQuestionsLoading, setInlineQuestionsLoading] = useState(false);
  const [expandedLevelIdx, setExpandedLevelIdx] = useState(null); // which level's question picker is open
  const [inlineQFilter, setInlineQFilter] = useState({ category: '', subCategory: '', subject: '', search: '', onlyMine: false });

  const fetchInlineQuestions = async () => {
    setInlineQuestionsLoading(true);
    try {
      const data = await examLevelAPI.getQuestionsForAssignment({ limit: 1000 });
      setInlineQuestions(Array.isArray(data) ? data : data?.questions || []);
    } catch (e) {
      console.error('fetchInlineQuestions error', e);
    } finally {
      setInlineQuestionsLoading(false);
    }
  };

  const addInlineLevel = () => {
    const nextOrder = inlineLevels.length + 1;
    setInlineLevels(prev => [...prev, { name: `Level ${nextOrder}`, order: nextOrder, passPercentage: 50, questions: [] }]);
    if (inlineQuestions.length === 0) fetchInlineQuestions();
  };

  const removeInlineLevel = (idx) => {
    setInlineLevels(prev => prev.filter((_, i) => i !== idx));
    if (expandedLevelIdx === idx) setExpandedLevelIdx(null);
  };

  const updateInlineLevel = (idx, field, value) => {
    setInlineLevels(prev => prev.map((lvl, i) => i === idx ? { ...lvl, [field]: value } : lvl));
  };

  const toggleInlineQuestion = (levelIdx, questionId) => {
    setInlineLevels(prev => {
      const usedElsewhere = prev.some((l, i) => i !== levelIdx && l.questions.includes(questionId));
      if (usedElsewhere) return prev;
      return prev.map((lvl, i) => {
        if (i !== levelIdx) return lvl;
        const already = lvl.questions.includes(questionId);
        return { ...lvl, questions: already ? lvl.questions.filter(q => q !== questionId) : [...lvl.questions, questionId] };
      });
    });
  };

  const filteredInlineQuestions = useMemo(() => {
    return inlineQuestions.filter(q => {
      if (inlineQFilter.onlyMine && currentUserId) {
        const creatorId = q.createdBy?._id || q.createdBy;
        if (creatorId !== currentUserId) return false;
      }
      if (inlineQFilter.category && q.category?._id !== inlineQFilter.category && q.category !== inlineQFilter.category) return false;
      if (inlineQFilter.subCategory && q.subCategory?._id !== inlineQFilter.subCategory && q.subCategory !== inlineQFilter.subCategory) return false;
      if (inlineQFilter.subject && q.subject?._id !== inlineQFilter.subject && q.subject !== inlineQFilter.subject) return false;
      if (inlineQFilter.search && !q.questionText?.toLowerCase().includes(inlineQFilter.search.toLowerCase())) return false;
      return true;
    });
  }, [inlineQuestions, inlineQFilter, currentUserId]);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructionTemplate: '',
    category: '',
    subCategory: '',
    subject: '',
    duration: 60,
    totalMarks: 100,
    passPercentage: 40,
    negativeMarking: 0,
    fee: 0,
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

  const getExamPhase = (exam, nowMs = Date.now()) => {
    const startMs = exam.startTime ? new Date(exam.startTime).getTime() : null;
    let endMs = exam.endTime ? new Date(exam.endTime).getTime() : null;
    if (!endMs && startMs && exam.duration) {
      endMs = startMs + Number(exam.duration) * 60000;
    }
    if (endMs && endMs < nowMs) return 'past';
    if (startMs && startMs <= nowMs && (!endMs || endMs >= nowMs)) return 'live';
    if (startMs && startMs > nowMs) return 'upcoming';
    return 'unscheduled';
  };

  useEffect(() => {
    const nowMs = Date.now();
    let filtered = [...exams];

    // Optional toggle: hide exams with deleted category/subject only when showHistory is false
    if (!showHistory) {
      filtered = filtered.filter(exam => {
        const hasValidCategory = exam.category?.name || categories.find(cat => cat._id === exam.category);
        const hasValidSubCategory = !exam.subCategory || exam.subCategory?.name || subCategories.find(sub => sub._id === exam.subCategory);
        const hasValidSubject = exam.subject?.name || subjects.find(subj => subj._id === exam.subject);
        return hasValidCategory && hasValidSubCategory && hasValidSubject;
      });
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(exam =>
        exam.title?.toLowerCase().includes(term)
      );
    }
    if (statusFilter) {
      if (statusFilter === 'published') {
        filtered = filtered.filter(exam => exam.isPublished);
      } else if (statusFilter === 'draft') {
        filtered = filtered.filter(exam => !exam.isPublished);
      } else {
        filtered = filtered.filter(exam => exam.status === statusFilter);
      }
    }
    if (phaseFilter === 'live') {
      filtered = filtered.filter(exam => getExamPhase(exam, nowMs) === 'live');
    } else if (phaseFilter === 'upcoming') {
      filtered = filtered.filter(exam => getExamPhase(exam, nowMs) === 'upcoming');
    } else if (phaseFilter === 'published') {
      filtered = filtered.filter(exam => exam.isPublished);
    } else if (phaseFilter === 'past') {
      filtered = filtered.filter(exam => getExamPhase(exam, nowMs) === 'past');
    } else if (phaseFilter === 'draft') {
      filtered = filtered.filter(exam => !exam.isPublished);
    }
    if (categoryFilter) {
      filtered = filtered.filter(exam => (exam.category?._id || exam.category) === categoryFilter);
    }

    // Sort: upcoming (soonest first) -> live -> unscheduled (newest first) -> past (most recently ended first)
    const phasePriority = { upcoming: 0, live: 1, unscheduled: 2, past: 3 };
    filtered.sort((a, b) => {
      const pa = getExamPhase(a, nowMs);
      const pb = getExamPhase(b, nowMs);
      if (phasePriority[pa] !== phasePriority[pb]) {
        return phasePriority[pa] - phasePriority[pb];
      }
      if (pa === 'upcoming') {
        return new Date(a.startTime) - new Date(b.startTime);
      }
      if (pa === 'live') {
        return new Date(b.startTime) - new Date(a.startTime);
      }
      if (pa === 'past') {
        return new Date(b.endTime || b.startTime) - new Date(a.endTime || a.startTime);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    setFilteredExams(filtered);
    setCurrentPage(1);
  }, [exams, searchTerm, statusFilter, phaseFilter, categoryFilter, categories, subCategories, subjects, showHistory]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [examsData, categoriesData, subCategoriesData, subjectsData, classesData, batchesData, levelsData, instructionsData] = await Promise.all([
        examAPI.getAllExams(),
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
        classAPI.getAllClasses(),
        batchAPI.getAllBatches(),
        levelAPI.getAllLevels(),
        instructionAPI.getAllInstructions(),
      ]);

      const rawExams = Array.isArray(examsData) ? examsData : (examsData?.data || examsData?.exams || []);
      const rawCategories = Array.isArray(categoriesData) ? categoriesData : (categoriesData?.categories || categoriesData?.data || []);
      const rawSubCategories = Array.isArray(subCategoriesData) ? subCategoriesData : (subCategoriesData?.subCategories || subCategoriesData?.data || subCategoriesData?.subcategories || []);
      const rawSubjects = Array.isArray(subjectsData) ? subjectsData : (subjectsData?.subjects || subjectsData?.data || []);

      setExams(rawExams);
      setCategories(rawCategories);
      setSubCategories(rawSubCategories);
      setSubjects(rawSubjects);
      setClasses(classesData || []);
      setBatches(batchesData || []);
      setLevels(levelsData || []);
      setInstructions(instructionsData || []);

      // Debug: Check instructions data
      console.log('=== INSTRUCTIONS DEBUG ===');
      console.log('Instructions API Response:', instructionsData);
      console.log('Instructions State:', instructionsData);
      console.log('Active Instructions:', instructionsData?.filter?.(inst => inst.isActive) || []);
      console.log('Instructions Length:', instructionsData?.length || 0);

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
    if (!canCreateExam) {
      alert('You do not have permission to create exams.');
      return;
    }
    setSelectedExam(null);
    setFormData({
      title: '', 
      description: '', 
      instructionTemplate: '',
      category: '', 
      subCategory: '', 
      subject: '',
      duration: 60, 
      totalMarks: 100, 
      passPercentage: 40, 
      negativeMarking: 0, 
      fee: 0,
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
    setInlineLevels([]);
    setOriginalLevelIds([]);
    setExpandedLevelIdx(null);
    setInlineQFilter({ category: '', subCategory: '', subject: '', search: '' });
    setShowCreateModal(true);
  };


  const convertToLocalDateTime = (utcDate) => {
    if (!utcDate) return '';
    const date = new Date(utcDate);
    const localISOString = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString();
    return localISOString.slice(0, 16);
  };

  const handleEdit = async (exam) => {
    setSelectedExam(exam);
    setFormData({
      title: exam.title || '',
      description: exam.description || '',
      instructionTemplate: exam.instructionTemplate?._id || '',
      category: exam.category?._id || '',
      subCategory: exam.subCategory?._id || '',
      subject: exam.subject?._id || '',
      duration: exam.duration || 60,
      totalMarks: exam.totalMarks || 100,
      passPercentage: exam.passPercentage || 40,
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
    setExpandedLevelIdx(null);
    setInlineQFilter({ category: '', subCategory: '', subject: '', search: '' });
    if (inlineQuestions.length === 0) fetchInlineQuestions();
    try {
      const lvls = await examLevelAPI.getLevelsByExam(exam._id);
      const list = Array.isArray(lvls) ? lvls : lvls?.levels || [];
      const mapped = list.map((l, idx) => ({
        _id: l._id,
        name: l.name || `Level ${idx + 1}`,
        order: l.order || idx + 1,
        passPercentage: l.passPercentage ?? 50,
        questions: (l.questions || []).map(q => (typeof q === 'string' ? q : q._id)),
      }));
      setInlineLevels(mapped);
      setOriginalLevelIds(mapped.map(l => l._id));
    } catch (err) {
      console.error('Failed to load exam levels for edit:', err);
      setInlineLevels([]);
      setOriginalLevelIds([]);
    }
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
    if (!canDeleteExam) {
      alert('You do not have permission to delete exams.');
      return;
    }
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
    if (!canPublishExam) {
      alert('You do not have permission to publish or unpublish exams.');
      return;
    }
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
    
    console.log('=== EXAM CREATE DEBUG ===');
    console.log('Form Data Before Submit:', formData);
    console.log('Instruction Template Selected:', formData.instructionTemplate);
    
    try {
      // Prepare data with properly formatted times
      const dataToSend = {
        ...formData,
        levelsEnabled: inlineLevels.length > 0 ? true : formData.levelsEnabled,
        totalLevels: inlineLevels.length > 0 ? inlineLevels.length : formData.totalLevels,
        startTime: formData.startTime ? new Date(formData.startTime).toISOString() : undefined,
        endTime: formData.endTime ? new Date(formData.endTime).toISOString() : undefined,
        // Convert empty strings to undefined for optional fields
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

      console.log('Final dataToSend:', dataToSend);
      console.log('InstructionTemplate in dataToSend:', dataToSend.instructionTemplate);
      
      const createdExam = await examAPI.createExam(dataToSend);
      const newExamId = createdExam?._id || createdExam?.exam?._id || createdExam?.data?._id;

      // If there are inline levels, create them and assign questions
      if (newExamId && inlineLevels.length > 0) {
        for (const lvl of inlineLevels) {
          try {
            const createdLevel = await examLevelAPI.createLevel({
              exam: newExamId,
              name: lvl.name,
              order: lvl.order,
              passPercentage: lvl.passPercentage,
            });
            const levelId = createdLevel?._id || createdLevel?.level?._id;
            if (levelId && lvl.questions.length > 0) {
              await examLevelAPI.assignQuestions({ levelId, questions: lvl.questions });
            }
          } catch (lvlErr) {
            console.error('Error creating inline level:', lvlErr);
          }
        }
      }

      setInlineLevels([]);
      setExpandedLevelIdx(null);
      setInlineQFilter({ category: '', subCategory: '', subject: '', search: '' });
      alert('Exam created' + (inlineLevels.length > 0 ? ' with ' + inlineLevels.length + ' level(s)!' : '!'));
      setShowCreateModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to create exam:', error);
      alert(error.response?.data?.message || 'Failed to create exam');
    }
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    
    console.log('=== EXAM EDIT DEBUG ===');
    console.log('Form Data Before Edit:', formData);
    
    try {
      // Prepare data with properly formatted times
      const dataToSend = {
        ...formData,
        levelsEnabled: inlineLevels.length > 0 ? true : formData.levelsEnabled,
        totalLevels: inlineLevels.length > 0 ? inlineLevels.length : formData.totalLevels,
        startTime: formData.startTime ? new Date(formData.startTime).toISOString() : undefined,
        endTime: formData.endTime ? new Date(formData.endTime).toISOString() : undefined,
      };

      // Remove undefined values
      Object.keys(dataToSend).forEach(key =>
        dataToSend[key] === undefined && delete dataToSend[key]
      );

      console.log('Final dataToSend for edit:', dataToSend);

      await examAPI.updateExam(selectedExam._id, dataToSend);

      // Sync levels: delete removed levels, update existing, create new
      const currentIds = inlineLevels.filter(l => l._id).map(l => l._id);
      const removedIds = originalLevelIds.filter(id => !currentIds.includes(id));
      for (const delId of removedIds) {
        try {
          await examLevelAPI.deleteLevel(delId);
        } catch (err) {
          console.error('Error deleting removed level:', err);
        }
      }

      for (let i = 0; i < inlineLevels.length; i++) {
        const lvl = inlineLevels[i];
        try {
          let levelId = lvl._id;
          if (levelId) {
            await examLevelAPI.updateLevel(levelId, {
              name: lvl.name,
              order: lvl.order || i + 1,
              passPercentage: lvl.passPercentage,
            });
          } else {
            const createdLevel = await examLevelAPI.createLevel({
              exam: selectedExam._id,
              name: lvl.name,
              order: lvl.order || i + 1,
              passPercentage: lvl.passPercentage,
            });
            levelId = createdLevel?._id || createdLevel?.level?._id;
          }
          if (levelId) {
            await examLevelAPI.assignQuestions({ levelId, questions: lvl.questions || [] });
          }
        } catch (lvlErr) {
          console.error('Error syncing level in edit:', lvlErr);
        }
      }

      setInlineLevels([]);
      setOriginalLevelIds([]);
      setExpandedLevelIdx(null);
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

  if (!canViewExams) {
    return (
      <div className="exams-page">
        <div className="p-8 text-center bg-white rounded-lg border border-gray-200 shadow-sm mt-6">
          <div className="w-12 h-12 mx-auto mb-3 text-red-500 bg-red-100 rounded-full flex items-center justify-center font-bold text-xl">🔒</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
          <p className="text-gray-600 max-w-md mx-auto">
            Super Admin has disabled your permission to view the Exams Catalog. Please contact your administrator if you need access.
          </p>
        </div>
      </div>
    );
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
          {canCreateExam && (
            <Button onClick={handleAddNew} className="btn-primary">
              <Plus size={18} /> Create Exam
            </Button>
          )}
          {canManageLevels && (
            <Button onClick={() => navigate('/admin/exam-levels')} variant="outline" className="btn-outline">
              <Settings size={18} /> Manage All Levels
            </Button>
          )}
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
                {showHistory ? '👁️ Showing All' : '🔍 Valid Category Only'}
              </Button>
            </div>
          </div>

          {/* Lifecycle Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-gray-100">
            {[
              { id: 'all', label: `All Exams (${exams.length})` },
              { id: 'upcoming', label: 'Upcoming (Starting Soon)' },
              { id: 'live', label: 'Live (Running Now)' },
              { id: 'published', label: 'Published' },
              { id: 'past', label: 'Past (Ended)' },
              { id: 'draft', label: 'Draft' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPhaseFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  phaseFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
                  <th>Pass %</th>
                  <th>Levels</th>
                  <th>Instruction Template</th>
                  <th>Status</th>
                  <th>Scheduled</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExams.length === 0 ? (
                  <tr className="empty-row">
                    <td colSpan="8">No exams found. Create your first exam!</td>
                  </tr>
                ) : (
                  filteredExams
                    .slice((currentPage - 1) * EXAMS_PER_PAGE, currentPage * EXAMS_PER_PAGE)
                    .map(exam => (
                    <tr key={exam._id}>
                      <td>
                        <div className="exam-title-cell">
                          <div className="font-semibold">{exam.title}</div>
                          {exam.isMock && <Badge variant="outline">Mock</Badge>}
                        </div>
                      </td>
                      <td>{exam.duration} min</td>
                      <td>
                        <span className="text-sm font-medium text-green-600">
                          {exam.passPercentage || 40}%
                        </span>
                      </td>
                      <td>
                        {exam.levelsEnabled ? (
                          <Badge variant="outline" className="text-blue-600 bg-blue-50">
                            {exam.actualLevels || 0}/{exam.totalLevels} Level{exam.totalLevels > 1 ? 's' : ''}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Single</Badge>
                        )}
                      </td>
                      <td>
                        {console.log('Exam instructionTemplate:', exam.instructionTemplate)}
                        {exam.instructionTemplate ? (
                          <Badge variant="outline" className="text-purple-600 bg-purple-50">
                            📋 {exam.instructionTemplate.title || 'Template'}
                          </Badge>
                        ) : (
                          <span className="text-gray-400 text-sm">No Template</span>
                        )}
                      </td>
                      <td><Badge>{exam.isPublished ? 'Published' : 'Draft'}</Badge></td>
                      <td className="text-sm">
                        <div>{formatDateTime(exam.startTime)}</div>
                        {(() => {
                          const ph = getExamPhase(exam);
                          if (ph === 'live') return <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-green-100 text-green-700">Live Now</span>;
                          if (ph === 'upcoming') return <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-blue-100 text-blue-700">Upcoming</span>;
                          if (ph === 'past') return <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-gray-100 text-gray-600">Ended</span>;
                          return null;
                        })()}
                      </td>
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

                          {/* Edit Button */}
                          {canCreateExam && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(exam)}
                              title="Edit Exam, Levels & Questions"
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-700"
                            >
                              <Edit size={14} />
                              <span className="text-xs">Edit</span>
                            </Button>
                          )}

                          {/* Schedule Button */}
                          {canCreateExam && (
                            <Button size="sm" variant="ghost" onClick={() => handleSchedule(exam)} title="Schedule" className="flex items-center gap-1">
                              <Calendar size={14} />
                              <span className="text-xs">Schedule</span>
                            </Button>
                          )}

                          {/* Publish/Unpublish Button */}
                          {canPublishExam && (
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
                          )}

                          {/* Delete Button */}
                          {canDeleteExam && (
                            <Button size="sm" variant="ghost" onClick={() => handleDelete(exam._id)} title="Delete" className="flex items-center gap-1 text-red-600">
                              <Trash2 size={14} />
                              <span className="text-xs">Delete</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredExams.length > EXAMS_PER_PAGE && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 text-sm">
              <span className="text-gray-500">
                Showing {(currentPage - 1) * EXAMS_PER_PAGE + 1}–{Math.min(currentPage * EXAMS_PER_PAGE, filteredExams.length)} of {filteredExams.length} exams
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="px-2 font-medium text-gray-700">
                  Page {currentPage} of {Math.ceil(filteredExams.length / EXAMS_PER_PAGE)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= Math.ceil(filteredExams.length / EXAMS_PER_PAGE)}
                  onClick={() => setCurrentPage((p) => Math.min(Math.ceil(filteredExams.length / EXAMS_PER_PAGE), p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" style={{ maxWidth: '940px', maxHeight: '92vh', overflowY: 'auto', background: '#f8fafc', borderRadius: '16px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10, borderBottom: '1px solid #e5e7eb', padding: '18px 24px', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
              <div>
                <h2 className="modal-title" style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#111827' }}>Create New Exam</h2>
                <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6b7280' }}>Fill in exam details, eligibility, levels, and questions in one place</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmitCreate} className="modal-body" style={{ padding: '24px' }}>
              {/* 1. Basic Information */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📝</span> 1. Basic Information
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Exam Title *</label>
                    <input type="text" name="title" value={formData.title} onChange={handleFormChange} className="form-input" required placeholder="e.g., Abacus Level 1 Final Test" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Description</label>
                    <textarea name="description" value={formData.description} onChange={handleFormChange} className="form-input" rows="2" placeholder="Brief description of the exam" />
                  </div>
                </div>
              </div>

              {/* 2. Category, Subject & Template */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📚</span> 2. Category &amp; Subject
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Category *</label>
                    <select name="category" value={formData.category} onChange={handleFormChange} className="form-input" required>
                      <option value="">Select Category</option>
                      {categories.map(cat => (<option key={cat._id} value={cat._id}>{cat.name}</option>))}
                    </select>
                  </div>
                  {!formData.isCommonExam && (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Sub-Category</label>
                      <select name="subCategory" value={formData.subCategory} onChange={handleFormChange} className="form-input">
                        <option value="">Select Sub-Category</option>
                        {(Array.isArray(subCategories) ? subCategories : [])
                          .filter(sub => !formData.category || (sub.category?._id || sub.category) === formData.category)
                          .map(sub => (
                            <option key={sub._id} value={sub._id}>{sub.name}</option>
                          ))}
                      </select>
                    </div>
                  )}
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Subject *</label>
                    <select name="subject" value={formData.subject} onChange={handleFormChange} className="form-input" required>
                      <option value="">Select Subject</option>
                      {(Array.isArray(subjects) ? subjects : [])
                        .filter(subj => !formData.category || (subj.category?._id || subj.category) === formData.category)
                        .map(subj => (
                          <option key={subj._id} value={subj._id}>{subj.name}</option>
                        ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Instruction Template</label>
                    <select name="instructionTemplate" value={formData.instructionTemplate} onChange={handleFormChange} className="form-input">
                      <option value="">Select Instruction Template</option>
                      {instructions && instructions.length > 0 && instructions.filter(inst => inst.isActive).map(inst => (
                        <option key={inst._id} value={inst._id}>{inst.title}</option>
                      ))}
                    </select>
                    {(!instructions || instructions.length === 0 || instructions.filter(inst => inst.isActive).length === 0) && (
                      <small style={{ color: '#dc2626', display: 'block', marginTop: '4px', fontSize: '12px' }}>
                        No active instruction templates available.
                      </small>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Exam Configuration */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>⚙️</span> 3. Exam Configuration
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Duration (min) *</label>
                    <input type="number" name="duration" value={formData.duration} onChange={handleFormChange} className="form-input" min="1" required />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Total Marks</label>
                    <input type="number" name="totalMarks" value={formData.totalMarks} onChange={handleFormChange} className="form-input" min="0" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Pass Percentage (%)</label>
                    <input type="number" name="passPercentage" value={formData.passPercentage} onChange={handleFormChange} className="form-input" min="0" max="100" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Negative Marking</label>
                    <input type="number" name="negativeMarking" value={formData.negativeMarking} onChange={handleFormChange} className="form-input" min="0" step="0.25" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Fee (₹)</label>
                    <input type="number" name="fee" value={formData.fee} onChange={handleFormChange} className="form-input" min="0" />
                  </div>
                </div>
              </div>

              {/* 4. Eligibility & Access */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>👥</span> 4. Eligibility &amp; Access
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Default Level</label>
                    <select name="level" value={formData.level} onChange={handleFormChange} className="form-input">
                      <option value="">Select Level</option>
                      {levels.map(lvl => (<option key={lvl._id} value={lvl._id}>{lvl.name}</option>))}
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', padding: '8px 14px', borderRadius: '8px', border: '1px solid #c7d2fe', background: formData.isCommonExam ? '#eef2ff' : '#f9fafb', fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>
                    <input
                      type="checkbox"
                      name="isCommonExam"
                      checked={formData.isCommonExam}
                      onChange={handleFormChange}
                      style={{ width: '16px', height: '16px', accentColor: '#6366f1', margin: 0, flexShrink: 0 }}
                    />
                    <span>Common Exam (Visible to All Students)</span>
                  </label>
                </div>

                {!formData.isCommonExam && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                    <div>
                      <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>Allowed Classes (Select Multiple)</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {classes.map(cls => {
                          const checked = formData.allowedClasses.includes(cls._id);
                          return (
                            <label
                              key={cls._id}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                                padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
                                border: checked ? '1px solid #6366f1' : '1px solid #d1d5db',
                                background: checked ? '#eef2ff' : '#ffffff',
                                color: checked ? '#4338ca' : '#374151',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const newClasses = e.target.checked
                                    ? [...formData.allowedClasses, cls._id]
                                    : formData.allowedClasses.filter(id => id !== cls._id);
                                  setFormData({ ...formData, allowedClasses: newClasses });
                                }}
                                style={{ width: '15px', height: '15px', accentColor: '#6366f1', margin: 0, flexShrink: 0 }}
                              />
                              <span>{cls.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="form-label" style={{ display: 'block', marginBottom: '8px' }}>Batches (Select Multiple)</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {batches.map(batch => {
                          const checked = formData.batches.includes(batch._id);
                          return (
                            <label
                              key={batch._id}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                                padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
                                border: checked ? '1px solid #6366f1' : '1px solid #d1d5db',
                                background: checked ? '#eef2ff' : '#ffffff',
                                color: checked ? '#4338ca' : '#374151',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const newBatches = e.target.checked
                                    ? [...formData.batches, batch._id]
                                    : formData.batches.filter(id => id !== batch._id);
                                  setFormData({ ...formData, batches: newBatches });
                                }}
                                style={{ width: '15px', height: '15px', accentColor: '#6366f1', margin: 0, flexShrink: 0 }}
                              />
                              <span>{batch.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Scheduling & Proctoring */}
              <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#1e1b4b', marginBottom: '16px', paddingBottom: '10px', borderBottom: '2px solid #e0e7ff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📅</span> 5. Scheduling &amp; Proctoring Settings
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Portal Start Time</label>
                    <input type="datetime-local" name="startTime" value={formData.startTime} onChange={handleFormChange} className="form-input" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Portal End Time</label>
                    <input type="datetime-local" name="endTime" value={formData.endTime} onChange={handleFormChange} className="form-input" />
                  </div>
                  {!formData.isMock && (
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Allowed Attempts</label>
                      <input type="number" name="maxAttempts" value={formData.maxAttempts} onChange={handleFormChange} className="form-input" min="1" placeholder="1" />
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {[
                    { name: 'isMock', label: 'Mock Test' },
                    { name: 'fullscreenRequired', label: '🖥️ Fullscreen Required' },
                    { name: 'cameraRequired', label: '📷 Camera Required' },
                    { name: 'microphoneRequired', label: '🎤 Microphone Required' },
                  ].map(opt => (
                    <label
                      key={opt.name}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
                        padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: '500',
                        border: formData[opt.name] ? '1px solid #6366f1' : '1px solid #d1d5db',
                        background: formData[opt.name] ? '#eef2ff' : '#f9fafb',
                        color: formData[opt.name] ? '#4338ca' : '#374151',
                      }}
                    >
                      <input
                        type="checkbox"
                        name={opt.name}
                        checked={formData[opt.name]}
                        onChange={handleFormChange}
                        style={{ width: '15px', height: '15px', accentColor: '#6366f1', margin: 0, flexShrink: 0 }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* ⭐ 6. Inline Level Builder — always visible in Create Exam */}
              {(
                <div style={{ marginBottom: '24px', border: '2px solid #6366f1', borderRadius: '12px', padding: '20px', background: '#f5f3ff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#4338ca', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                      🏆 Create Levels &amp; Add Questions
                    </h3>
                    <button
                      type="button"
                      onClick={addInlineLevel}
                      style={{ background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}
                    >
                      + Add Level
                    </button>
                  </div>

                  {inlineLevels.length === 0 && (
                    <div style={{ textAlign: 'center', color: '#6b7280', padding: '20px 0', fontSize: '14px' }}>
                      No levels yet. Click <strong>+ Add Level</strong> to create Level 1, Level 2, etc.
                    </div>
                  )}

                  {inlineLevels.map((lvl, idx) => (
                    <div key={idx} style={{ background: 'white', border: '1px solid #c7d2fe', borderRadius: '10px', marginBottom: '12px', overflow: 'hidden' }}>
                      {/* Level Header */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: '#ede9fe', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '700', color: '#4338ca', minWidth: '70px' }}>Level {idx + 1}</span>
                        <input
                          type="text"
                          value={lvl.name}
                          onChange={(e) => updateInlineLevel(idx, 'name', e.target.value)}
                          placeholder="Level name"
                          style={{ flex: 1, border: '1px solid #c7d2fe', borderRadius: '6px', padding: '6px 10px', fontSize: '14px', minWidth: '120px' }}
                        />
                        <input
                          type="number"
                          value={lvl.passPercentage}
                          onChange={(e) => updateInlineLevel(idx, 'passPercentage', parseInt(e.target.value) || 0)}
                          min="0" max="100"
                          title="Pass Percentage"
                          style={{ width: '70px', border: '1px solid #c7d2fe', borderRadius: '6px', padding: '6px 8px', fontSize: '14px' }}
                        />
                        <span style={{ fontSize: '12px', color: '#6b7280' }}>% pass</span>
                        <button
                          type="button"
                          onClick={() => setExpandedLevelIdx(expandedLevelIdx === idx ? null : idx)}
                          style={{ background: '#4f46e5', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap' }}
                        >
                          {expandedLevelIdx === idx ? '▲ Hide Questions' : `▼ Questions (${lvl.questions.length})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeInlineLevel(idx)}
                          style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontSize: '14px' }}
                          title="Remove Level"
                        >
                          ✕
                        </button>
                      </div>

                      {/* Question Picker for this level */}
                      {expandedLevelIdx === idx && (
                        <div style={{ padding: '16px' }}>
                          {/* Filters */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                            <input
                              type="text"
                              placeholder="🔍 Search questions..."
                              value={inlineQFilter.search}
                              onChange={(e) => setInlineQFilter(f => ({ ...f, search: e.target.value }))}
                              style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 10px', fontSize: '13px' }}
                            />
                            <button
                              type="button"
                              onClick={() => setInlineQFilter(f => ({ ...f, onlyMine: !f.onlyMine }))}
                              style={{
                                border: inlineQFilter.onlyMine ? '1px solid #4f46e5' : '1px solid #d1d5db',
                                background: inlineQFilter.onlyMine ? '#4f46e5' : '#ffffff',
                                color: inlineQFilter.onlyMine ? '#ffffff' : '#374151',
                                borderRadius: '6px',
                                padding: '6px 10px',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              {inlineQFilter.onlyMine ? '✓ My Questions Only' : 'My Questions'}
                            </button>
                            <select
                              value={inlineQFilter.category}
                              onChange={(e) => setInlineQFilter(f => ({ ...f, category: e.target.value, subCategory: '', subject: '' }))}
                              style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                            >
                              <option value="">All Categories</option>
                              {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                            </select>
                            <select
                              value={inlineQFilter.subCategory}
                              onChange={(e) => setInlineQFilter(f => ({ ...f, subCategory: e.target.value, subject: '' }))}
                              style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                            >
                              <option value="">All SubCategories</option>
                              {subCategories.filter(s => !inlineQFilter.category || s.category?._id === inlineQFilter.category || s.category === inlineQFilter.category).map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                            </select>
                            <select
                              value={inlineQFilter.subject}
                              onChange={(e) => setInlineQFilter(f => ({ ...f, subject: e.target.value }))}
                              style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                            >
                              <option value="">All Subjects</option>
                              {subjects.filter(s => !inlineQFilter.subCategory || s.subCategory?._id === inlineQFilter.subCategory || s.subCategory === inlineQFilter.subCategory).map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                            </select>
                          </div>

                          {/* Question List */}
                          <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                            {inlineQuestionsLoading ? (
                              <div style={{ textAlign: 'center', padding: '24px', color: '#9ca3af' }}>Loading questions...</div>
                            ) : filteredInlineQuestions.length === 0 ? (
                              <div style={{ textAlign: 'center', padding: '24px', color: '#9ca3af' }}>No questions found. Try different filters.</div>
                            ) : (
                              filteredInlineQuestions.map(q => (
                                <label
                                  key={q._id}
                                  style={{
                                    display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 14px',
                                    borderBottom: '1px solid #f3f4f6', cursor: 'pointer',
                                    background: lvl.questions.includes(q._id) ? '#ede9fe' : 'white'
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={lvl.questions.includes(q._id)}
                                    onChange={() => toggleInlineQuestion(idx, q._id)}
                                    style={{ marginTop: '3px', flexShrink: 0 }}
                                  />
                                  <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '13px', color: '#111827', marginBottom: '4px' }}>{q.questionText}</div>
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                      {q.category?.name && <span style={{ background: '#dbeafe', color: '#1e40af', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.category.name}</span>}
                                      {q.difficulty && <span style={{ background: '#fef3c7', color: '#92400e', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.difficulty}</span>}
                                      {q.marks && <span style={{ background: '#d1fae5', color: '#065f46', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.marks} marks</span>}
                                    </div>
                                  </div>
                                </label>
                              ))
                            )}
                          </div>
                          <div style={{ marginTop: '8px', fontSize: '13px', color: '#6b7280' }}>
                            {lvl.questions.length} question{lvl.questions.length !== 1 ? 's' : ''} selected for this level
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="modal-footer" style={{ position: 'sticky', bottom: 0, backgroundColor: 'white', padding: '16px 0', borderTop: '1px solid #e5e7eb', marginTop: '24px' }}>
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button type="submit" className="btn-primary">Create Exam{inlineLevels.length > 0 ? ` with ${inlineLevels.length} Level(s)` : ''}</Button>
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
                <div className="form-group">
                  <label className="form-label">Duration (min) *</label>
                  <input type="number" name="duration" value={formData.duration} onChange={handleFormChange} className="form-input" min="1" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Marks</label>
                  <input type="number" name="totalMarks" value={formData.totalMarks} onChange={handleFormChange} className="form-input" min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Pass Percentage (%)</label>
                  <input type="number" name="passPercentage" value={formData.passPercentage} onChange={handleFormChange} className="form-input" min="0" max="100" />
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
              {/* ⭐ Inline Level Builder in Edit Exam */}
              <div style={{ marginTop: '20px', marginBottom: '20px', border: '2px solid #6366f1', borderRadius: '12px', padding: '20px', background: '#f5f3ff' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#4338ca', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                    🏆 Levels &amp; Questions
                  </h3>
                  <button
                    type="button"
                    onClick={addInlineLevel}
                    style={{ background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}
                  >
                    + Add Level
                  </button>
                </div>

                {inlineLevels.length === 0 && (
                  <div style={{ textAlign: 'center', color: '#6b7280', padding: '16px 0', fontSize: '14px' }}>
                    No levels yet. Click <strong>+ Add Level</strong> to create Level 1, Level 2, etc.
                  </div>
                )}

                {inlineLevels.map((lvl, idx) => (
                  <div key={lvl._id || idx} style={{ background: 'white', border: '1px solid #c7d2fe', borderRadius: '10px', marginBottom: '12px', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: '#ede9fe', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '700', color: '#4338ca', minWidth: '70px' }}>Level {idx + 1}</span>
                      <input
                        type="text"
                        value={lvl.name}
                        onChange={(e) => updateInlineLevel(idx, 'name', e.target.value)}
                        placeholder="Level name"
                        style={{ flex: 1, border: '1px solid #c7d2fe', borderRadius: '6px', padding: '6px 10px', fontSize: '14px', minWidth: '120px' }}
                      />
                      <input
                        type="number"
                        value={lvl.passPercentage}
                        onChange={(e) => updateInlineLevel(idx, 'passPercentage', parseInt(e.target.value) || 0)}
                        min="0" max="100"
                        title="Pass Percentage"
                        style={{ width: '70px', border: '1px solid #c7d2fe', borderRadius: '6px', padding: '6px 8px', fontSize: '14px' }}
                      />
                      <span style={{ fontSize: '12px', color: '#6b7280' }}>% pass</span>
                      <button
                        type="button"
                        onClick={() => setExpandedLevelIdx(expandedLevelIdx === idx ? null : idx)}
                        style={{ background: '#4f46e5', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap' }}
                      >
                        {expandedLevelIdx === idx ? '▲ Hide Questions' : `▼ Questions (${lvl.questions.length})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeInlineLevel(idx)}
                        style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontSize: '14px' }}
                        title="Remove Level"
                      >
                        ✕
                      </button>
                    </div>

                    {expandedLevelIdx === idx && (
                      <div style={{ padding: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                          <input
                            type="text"
                            placeholder="🔍 Search questions..."
                            value={inlineQFilter.search}
                            onChange={(e) => setInlineQFilter(f => ({ ...f, search: e.target.value }))}
                            style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 10px', fontSize: '13px' }}
                          />
                          <button
                            type="button"
                            onClick={() => setInlineQFilter(f => ({ ...f, onlyMine: !f.onlyMine }))}
                            style={{
                              border: inlineQFilter.onlyMine ? '1px solid #4f46e5' : '1px solid #d1d5db',
                              background: inlineQFilter.onlyMine ? '#4f46e5' : '#ffffff',
                              color: inlineQFilter.onlyMine ? '#ffffff' : '#374151',
                              borderRadius: '6px',
                              padding: '6px 10px',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            {inlineQFilter.onlyMine ? '✓ My Questions Only' : 'My Questions'}
                          </button>
                          <select
                            value={inlineQFilter.category}
                            onChange={(e) => setInlineQFilter(f => ({ ...f, category: e.target.value, subCategory: '', subject: '' }))}
                            style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                          >
                            <option value="">All Categories</option>
                            {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                          </select>
                          <select
                            value={inlineQFilter.subCategory}
                            onChange={(e) => setInlineQFilter(f => ({ ...f, subCategory: e.target.value, subject: '' }))}
                            style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                          >
                            <option value="">All SubCategories</option>
                            {subCategories.filter(s => !inlineQFilter.category || s.category?._id === inlineQFilter.category || s.category === inlineQFilter.category).map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                          </select>
                          <select
                            value={inlineQFilter.subject}
                            onChange={(e) => setInlineQFilter(f => ({ ...f, subject: e.target.value }))}
                            style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '13px' }}
                          >
                            <option value="">All Subjects</option>
                            {subjects.filter(s => !inlineQFilter.subCategory || s.subCategory?._id === inlineQFilter.subCategory || s.subCategory === inlineQFilter.subCategory).map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                          </select>
                        </div>
                        <div style={{ maxHeight: '260px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                          {inlineQuestionsLoading ? (
                            <div style={{ textAlign: 'center', padding: '24px', color: '#9ca3af' }}>Loading questions...</div>
                          ) : filteredInlineQuestions.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '24px', color: '#9ca3af' }}>No questions found.</div>
                          ) : (
                            filteredInlineQuestions.map(q => (
                              <label
                                key={q._id}
                                style={{
                                  display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 14px',
                                  borderBottom: '1px solid #f3f4f6', cursor: 'pointer',
                                  background: lvl.questions.includes(q._id) ? '#ede9fe' : 'white'
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={lvl.questions.includes(q._id)}
                                  onChange={() => toggleInlineQuestion(idx, q._id)}
                                  style={{ marginTop: '3px', flexShrink: 0 }}
                                />
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: '13px', color: '#111827', marginBottom: '4px' }}>{q.questionText}</div>
                                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {q.category?.name && <span style={{ background: '#dbeafe', color: '#1e40af', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.category.name}</span>}
                                    {q.difficulty && <span style={{ background: '#fef3c7', color: '#92400e', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.difficulty}</span>}
                                    {q.marks && <span style={{ background: '#d1fae5', color: '#065f46', borderRadius: '4px', padding: '2px 6px', fontSize: '11px' }}>{q.marks} marks</span>}
                                  </div>
                                </div>
                              </label>
                            ))
                          )}
                        </div>
                        <div style={{ marginTop: '8px', fontSize: '13px', color: '#6b7280' }}>
                          {lvl.questions.length} question{lvl.questions.length !== 1 ? 's' : ''} selected for this level
                        </div>
                      </div>
                    )}
                  </div>
                ))}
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
