import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Search, Filter } from 'lucide-react';
import * as examLevelAPI from '@/api/examLevel.api';
import * as categoryAPI from '@/api/category.api';
import * as subCategoryAPI from '@/api/subCategory.api';
import * as subjectAPI from '@/api/subject.api';

export default function AssignQuestionsModal({ open, level, onClose, onSubmit }) {
  const [questions, setQuestions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    category: '',
    subCategory: '',
    subject: '',
  });

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    if (open) {
      fetchFilterOptions();
      // Pre-select already assigned questions
      if (level?.questions) {
        const questionIds = level.questions.map((q) =>
          typeof q === 'string' ? q : q._id
        );
        setSelected(questionIds);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, level]);

  useEffect(() => {
    if (open) {
      fetchQuestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, open]);

  const fetchFilterOptions = async () => {
    try {
      const [cats, subs, subjs] = await Promise.all([
        categoryAPI.getAllCategories(),
        subCategoryAPI.getAllSubCategories(),
        subjectAPI.getAllSubjects(),
      ]);
      setCategories(cats || []);
      setSubCategories(subs || []);
      setSubjects(subjs || []);
    } catch (error) {
      console.error('Error fetching filter options:', error);
    }
  };

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      console.log('Fetching questions with filters:', filters);
      
      // Use the main questions filter endpoint for better results
      const data = await examLevelAPI.getQuestionsForAssignment(filters);
      console.log('Questions fetched:', data.length);
      
      setQuestions(data || []);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleQuestion = (questionId) => {
    setSelected((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const handleSubmit = () => {
    onSubmit(selected);
  };

  const handleClose = () => {
    setSelected([]);
    setFilters({ category: '', subCategory: '', subject: '' });
    onClose();
  };

  if (!open || !level) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Assign Questions to {level.name}
          </DialogTitle>
          <DialogDescription>
            Select questions to assign to this level. Selected: {selected.length}
          </DialogDescription>
        </DialogHeader>

        {/* Filters */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-sm font-medium mb-1 block">Category</label>
            <select
              className="w-full border rounded-md p-2 text-sm"
              value={filters.category}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value, subCategory: '', subject: '' })
              }
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Sub Category</label>
            <select
              className="w-full border rounded-md p-2 text-sm"
              value={filters.subCategory}
              onChange={(e) => setFilters({ ...filters, subCategory: e.target.value, subject: '' })}
              disabled={!filters.category}
            >
              <option value="">All Sub Categories</option>
              {subCategories
                .filter(
                  (sub) =>
                    !filters.category ||
                    sub.category._id === filters.category ||
                    sub.category === filters.category
                )
                .map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    {sub.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">Subject</label>
            <select
              className="w-full border rounded-md p-2 text-sm"
              value={filters.subject}
              onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
              disabled={!filters.subCategory}
            >
              <option value="">All Subjects</option>
              {subjects
                .filter((subj) => {
                  if (!filters.subCategory) return false;
                  const subjSubCat = subj.subCategory?._id || subj.subCategory;
                  return subjSubCat === filters.subCategory;
                })
                .map((subj) => (
                  <option key={subj._id} value={subj._id}>
                    {subj.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Questions List */}
        <div className="border rounded-lg overflow-hidden">
          <div className="max-h-[400px] overflow-y-auto p-4">
            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading questions...</div>
            ) : questions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Search className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>No questions found with selected filters</p>
              </div>
            ) : (
              <div className="space-y-2">
                {questions.map((question) => (
                  <label
                    key={question._id}
                    className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-all hover:bg-gray-50 ${
                      selected.includes(question._id) ? 'bg-purple-50 border-purple-300' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(question._id)}
                      onChange={() => toggleQuestion(question._id)}
                      className="mt-1 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 mb-2">
                        {question.questionText}
                      </p>
                      <div className="flex gap-2 flex-wrap mb-2">
                        {question.category?.name && (
                          <Badge variant="secondary" className="text-xs">
                            {question.category.name}
                          </Badge>
                        )}
                        {question.subCategory?.name && (
                          <Badge variant="outline" className="text-xs">
                            {question.subCategory.name}
                          </Badge>
                        )}
                        {question.subject?.name && (
                          <Badge variant="outline" className="text-xs">
                            {question.subject.name}
                          </Badge>
                        )}
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <Badge className="text-xs bg-blue-100 text-blue-700">
                          {question.difficulty || 'N/A'}
                        </Badge>
                        <Badge className="text-xs bg-green-100 text-green-700">
                          {question.marks || 0} marks
                        </Badge>
                        <Badge className="text-xs bg-orange-100 text-orange-700">
                          ⏱️ {question.timeLimit || 0}s
                        </Badge>
                        <Badge className="text-xs bg-gray-100 text-gray-700">
                          {question.type || 'N/A'}
                        </Badge>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <p className="text-sm text-gray-600">
            {selected.length} question{selected.length !== 1 ? 's' : ''} selected
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={selected.length === 0}>
              Assign {selected.length} Question{selected.length !== 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

