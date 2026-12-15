import { useState, useEffect } from 'react';
import { Award, Upload, FileText, Trophy, User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { generateCertificate } from '@/api/certificates.api';
import { getAllExams } from '@/api/exam.api';
import { getAttemptsByExam } from '@/api/examAttempt.api';
import { hasPermission } from '@/config/permissions';
import './CertificateGeneration.css';

const CERTIFICATE_TYPES = {
    COURSE: 'course',
    PARTICIPATION: 'participation',
    POSITION: 'position',
};

const PLACEHOLDERS = {
    course: ['{{$username}}', '{{$course_name}}'],
    participation: ['{{$username}}', '{{$father_name}}', '{{$course_name}}', '{{$choose_level}}', '{{$choose_category}}', '{{$terms}}'],
    position: ['{{$username}}', '{{$rank}}', '{{$course_name}}'],
};

const TEMPLATE_EXAMPLES = {
    course: '<span><b>{{$username}}</b> completed <b>{{$course_name}}</b></span>',
    participation: '<span style="font-size:18px; font-style:italic;">This is to certify that </br><b style="padding:0 10px; font-size:26px;">{{$username}}</b></br> S/o D/o <b style="padding:0 10px;">{{$father_name}}</b> has participated in </br><b style="padding:0 10px;">{{$course_name}}</b> in 4th Online International Level Abacus Arithmetic Competition, July 8 to 12, 2025 in the category <b style="padding:0 10px;">{{$choose_category}}</b> term <b style="padding:0 10px;">{{$terms}}</b> of level <b style="padding:0 10px;">{{$choose_level}}</b> </br> held online on RIGHT GUIDE portal.</span>',
    position: '<span><b>{{$username}}</b> secured <b>Rank {{$rank}}</b> in <b>{{$course_name}}</b></span>',
};

export default function CertificateGeneration() {
    const userRole = (() => {
        try {
            return JSON.parse(localStorage.getItem('user'))?.role || 'admin';
        } catch {
            return 'admin';
        }
    })();
    const canGenerate = hasPermission(userRole, 'MANAGE_CERTIFICATES');

    const [certificateType, setCertificateType] = useState(CERTIFICATE_TYPES.COURSE);
    const [exams, setExams] = useState([]);
    const [selectedExam, setSelectedExam] = useState('');
    const [examAttempts, setExamAttempts] = useState([]);
    const [selectedAttempt, setSelectedAttempt] = useState('');
    const [rank, setRank] = useState('');
    const [templateHtml, setTemplateHtml] = useState('');
    const [templatePdf, setTemplatePdf] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingExams, setLoadingExams] = useState(true);
    const [loadingAttempts, setLoadingAttempts] = useState(false);

    // Fetch all exams on component mount
    useEffect(() => {
        fetchExams();
    }, []);

    // Fetch exam attempts when exam is selected
    useEffect(() => {
        if (selectedExam) {
            fetchExamAttempts(selectedExam);
        } else {
            setExamAttempts([]);
            setSelectedAttempt('');
        }
    }, [selectedExam]);

    const fetchExams = async () => {
        try {
            setLoadingExams(true);
            const data = await getAllExams();
            console.log('📚 Exams:', data);
            setExams(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetching exams:', error);
            alert('Failed to fetch exams');
        } finally {
            setLoadingExams(false);
        }
    };

    const fetchExamAttempts = async (examId) => {
        try {
            setLoadingAttempts(true);
            const data = await getAttemptsByExam(examId);
            console.log('✍️ Exam Attempts:', data);
            setExamAttempts(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetching exam attempts:', error);
            setExamAttempts([]);
        } finally {
            setLoadingAttempts(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setTemplatePdf(file);
        }
    };

    // Function to fetch image from public folder and convert to File object
    const getPublicImageAsFile = async () => {
        try {
            const response = await fetch('/Participation.jpeg');
            const blob = await response.blob();
            const file = new File([blob], 'Participation.jpeg', { type: 'image/jpeg' });
            return file;
        } catch (error) {
            console.error('Error fetching public image:', error);
            return null;
        }
    };

    const handleGenerate = async () => {
        if (!canGenerate) {
            alert('Access Denied: Super Admin has restricted certificate generation for your role.');
            return;
        }
        try {
            if (!selectedAttempt) {
                alert('Please select an exam and student');
                return;
            }

            if (!templateHtml) {
                alert('Please enter HTML template');
                return;
            }

            if (certificateType === CERTIFICATE_TYPES.POSITION && !rank) {
                alert('Please enter rank for position certificate');
                return;
            }

            setLoading(true);

            // Automatically get image from public folder
            const imageFile = await getPublicImageAsFile();
            if (!imageFile) {
                alert('Failed to load certificate template image');
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append('examAttemptId', selectedAttempt);
            formData.append('type', certificateType);
            formData.append('templateHtml', templateHtml);
            formData.append('templatePdf', imageFile); // Use public folder image

            if (certificateType === CERTIFICATE_TYPES.POSITION) {
                formData.append('rank', rank);
            }

            const result = await generateCertificate(formData);
            alert('Certificate generated successfully!');
            console.log('Certificate:', result);

            // Reset form
            setSelectedExam('');
            setSelectedAttempt('');
            setRank('');
            setTemplateHtml('');
            setTemplatePdf(null);
        } catch (error) {
            console.error('Error generating certificate:', error);
            alert('Failed to generate certificate. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const insertPlaceholder = (placeholder) => {
        setTemplateHtml(prev => prev + placeholder);
    };

    const loadTemplate = () => {
        setTemplateHtml(TEMPLATE_EXAMPLES[certificateType]);
    };

    // Get selected student details
    const selectedStudent = examAttempts.find(attempt => attempt._id === selectedAttempt);

    return (
        <div className="certificate-generation-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Certificate Generation</h1>
                    <p className="page-description">Generate certificates for students</p>
                </div>
            </div>

            <div className="certificate-form">
                {/* Certificate Type Selection */}
                <Card>
                    <CardHeader>
                        <CardTitle>Step 1: Select Certificate Type</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="certificate-types">
                            <button
                                className={`type-btn ${certificateType === CERTIFICATE_TYPES.COURSE ? 'active' : ''}`}
                                onClick={() => setCertificateType(CERTIFICATE_TYPES.COURSE)}
                            >
                                <Award className="w-6 h-6" />
                                <span>Course Certificate</span>
                            </button>

                            <button
                                className={`type-btn ${certificateType === CERTIFICATE_TYPES.PARTICIPATION ? 'active' : ''}`}
                                onClick={() => setCertificateType(CERTIFICATE_TYPES.PARTICIPATION)}
                            >
                                <User className="w-6 h-6" />
                                <span>Participation Certificate</span>
                            </button>

                            <button
                                className={`type-btn ${certificateType === CERTIFICATE_TYPES.POSITION ? 'active' : ''}`}
                                onClick={() => setCertificateType(CERTIFICATE_TYPES.POSITION)}
                            >
                                <Trophy className="w-6 h-6" />
                                <span>Position Certificate</span>
                            </button>
                        </div>
                    </CardContent>
                </Card>

                {/* Exam & Student Selection */}
                <Card>
                    <CardHeader>
                        <CardTitle>Step 2: Select Exam & Student</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="form-group">
                            <label htmlFor="exam">Select Exam *</label>
                            {loadingExams ? (
                                <p className="text-sm text-gray-500">Loading exams...</p>
                            ) : (
                                <select
                                    id="exam"
                                    value={selectedExam}
                                    onChange={(e) => setSelectedExam(e.target.value)}
                                    className="form-select"
                                >
                                    <option value="">-- Select an Exam --</option>
                                    {exams.map((exam) => (
                                        <option key={exam._id} value={exam._id}>
                                            {exam.title || exam.name || 'Unnamed Exam'}
                                        </option>
                                    ))}
                                </select>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                                First select the exam to see students who attempted it
                            </p>
                        </div>

                        {selectedExam && (
                            <div className="form-group mt-4">
                                <label htmlFor="student">Select Student *</label>
                                {loadingAttempts ? (
                                    <p className="text-sm text-gray-500">Loading students...</p>
                                ) : examAttempts.length === 0 ? (
                                    <p className="text-sm text-orange-500">No students have attempted this exam yet</p>
                                ) : (
                                    <select
                                        id="student"
                                        value={selectedAttempt}
                                        onChange={(e) => setSelectedAttempt(e.target.value)}
                                        className="form-select"
                                    >
                                        <option value="">-- Select a Student --</option>
                                        {examAttempts.map((attempt) => (
                                            <option key={attempt._id} value={attempt._id}>
                                                {attempt.user?.name || 'Unknown Student'} -
                                                {attempt.user?.email || 'No Email'}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                <p className="text-xs text-gray-500 mt-1">
                                    Students who have attempted the selected exam
                                </p>
                            </div>
                        )}

                        {selectedStudent && (
                            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                                <p className="text-sm font-semibold text-blue-900">Selected:</p>
                                <p className="text-sm text-blue-700">
                                    Student: {selectedStudent.user?.name || 'Unknown Student'}
                                </p>
                                <p className="text-xs text-blue-600">
                                    Attempt ID: {selectedStudent._id}
                                </p>
                            </div>
                        )}

                        {certificateType === CERTIFICATE_TYPES.POSITION && (
                            <div className="form-group mt-4">
                                <label htmlFor="rank">Rank/Position *</label>
                                <input
                                    type="number"
                                    id="rank"
                                    value={rank}
                                    onChange={(e) => setRank(e.target.value)}
                                    placeholder="e.g., 1"
                                    className="form-input"
                                    min="1"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Enter the rank secured by the student
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Template Upload - Now automatic from public folder */}
                <Card>
                    <CardHeader>
                        <CardTitle>Step 3: Certificate Template</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 bg-green-50 border border-green-200 rounded">
                            <div className="flex items-center gap-3">
                                <FileText className="w-6 h-6 text-green-600" />
                                <div>
                                    <p className="font-semibold text-green-900">Using Default Template</p>
                                    <p className="text-sm text-green-700">Participation.jpeg from server</p>
                                    <p className="text-xs text-green-600 mt-1">Template will be automatically attached when you generate the certificate</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* HTML Template Editor */}
                <Card>
                    <CardHeader>
                        <CardTitle>Step 4: Add Certificate Content</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="placeholders-info mb-4">
                            <p className="text-sm font-semibold mb-2">Available Placeholders:</p>
                            <div className="flex flex-wrap gap-2">
                                {PLACEHOLDERS[certificateType].map((placeholder) => (
                                    <Badge
                                        key={placeholder}
                                        className="cursor-pointer bg-blue-100 text-blue-700 hover:bg-blue-200"
                                        onClick={() => insertPlaceholder(placeholder)}
                                    >
                                        {placeholder}
                                    </Badge>
                                ))}
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                Click on a placeholder to insert it into the template
                            </p>
                        </div>

                        <div className="form-group">
                            <div className="flex items-center justify-between mb-2">
                                <label htmlFor="templateHtml">HTML Template *</label>
                                <button
                                    type="button"
                                    onClick={loadTemplate}
                                    className="text-sm px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition"
                                >
                                    📝 Load Template Example
                                </button>
                            </div>
                            <textarea
                                id="templateHtml"
                                value={templateHtml}
                                onChange={(e) => setTemplateHtml(e.target.value)}
                                placeholder="Enter HTML content with placeholders..."
                                className="form-textarea"
                                rows={8}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                The content will be added to the template image in the empty space
                            </p>
                        </div>

                        {/* Template Examples */}
                        <div className="template-examples mt-4">
                            <p className="text-sm font-semibold mb-2">Template Examples:</p>
                            <div className="example-templates">
                                {certificateType === CERTIFICATE_TYPES.COURSE && (
                                    <code className="example-code">
                                        &lt;span&gt;&lt;b&gt;{'{'}{'{'} $username {'}'}{'}'}
                                        &lt;/b&gt; completed &lt;b&gt;{'{'}{'{'} $course_name {'}'}{'}'}
                                        &lt;/b&gt;&lt;/span&gt;
                                    </code>
                                )}
                                {certificateType === CERTIFICATE_TYPES.PARTICIPATION && (
                                    <code className="example-code">
                                        &lt;span style="font-size:18px; font-style:italic;"&gt;This is to certify that &lt;/br&gt;&lt;b style="padding:0 10px; font-size:26px;"&gt;{'{'}{'{'} $username {'}'}{'}'}
                                        &lt;/b&gt;&lt;/br&gt; S/o D/o &lt;b style="padding:0 10px;"&gt;{'{'}{'{'} $father_name {'}'}{'}'}
                                        &lt;/b&gt; has participated in &lt;/br&gt;&lt;b style="padding:0 10px;"&gt;{'{'}{'{'} $course_name {'}'}{'}'}
                                        &lt;/b&gt; in 4th Online International Level Abacus Arithmetic Competition, July 8 to 12, 2025 in the category &lt;b style="padding:0 10px;"&gt;{'{'}{'{'} $choose_category {'}'}{'}'}
                                        &lt;/b&gt; term &lt;b style="padding:0 10px;"&gt;{'{'}{'{'} $terms {'}'}{'}'}
                                        &lt;/b&gt; of level &lt;b style="padding:0 10px;"&gt;{'{'}{'{'} $choose_level {'}'}{'}'}
                                        &lt;/b&gt; &lt;/br&gt; held online on RIGHT GUIDE portal.&lt;/span&gt;
                                    </code>
                                )}
                                {certificateType === CERTIFICATE_TYPES.POSITION && (
                                    <code className="example-code">
                                        &lt;span&gt;&lt;b&gt;{'{'}{'{'} $username {'}'}{'}'}
                                        &lt;/b&gt; secured &lt;b&gt;Rank {'{'}{'{'} $rank {'}'}{'}'}
                                        &lt;/b&gt; in &lt;b&gt;{'{'}{'{'} $course_name {'}'}{'}'}
                                        &lt;/b&gt;&lt;/span&gt;
                                    </code>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Generate Button */}
                <div className="flex justify-end mt-6">
                    <Button
                        onClick={handleGenerate}
                        disabled={loading || !selectedAttempt || !canGenerate}
                        size="lg"
                        className="px-8"
                    >
                        <FileText className="w-5 h-5 mr-2" />
                        {loading ? 'Generating...' : 'Generate Certificate'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
