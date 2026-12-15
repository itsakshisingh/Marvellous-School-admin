import { useState, useEffect } from 'react';
import { DollarSign, Users, Send, Search, RefreshCw, Wallet as WalletIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import CreditWalletModal from '@/components/modals/CreditWalletModal';
import { creditWallet, getAllWallets } from '@/api/wallet.api';
import { studentsAPI } from '@/api/students.api';
import { hasPermission } from '@/config/permissions';
import './WalletCredit.css';

export default function WalletCredit() {
    const userRole = (() => {
        try {
            return JSON.parse(localStorage.getItem('user'))?.role || 'admin';
        } catch {
            return 'admin';
        }
    })();
    const canCredit = hasPermission(userRole, 'CREDIT_WALLET');

    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [wallets, setWallets] = useState({});
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [stats, setStats] = useState({
        totalStudents: 0,
        activeStudents: 0,
        totalWalletAmount: 0,
    });

    useEffect(() => {
        fetchStudents();
    }, []);

    useEffect(() => {
        // Filter students based on search query
        if (searchQuery.trim()) {
            const filtered = students.filter(student =>
                student.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                student.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                student.grade?.toLowerCase().includes(searchQuery.toLowerCase())
            );
            setFilteredStudents(filtered);
        } else {
            setFilteredStudents(students);
        }
    }, [searchQuery, students]);

    const fetchStudents = async () => {
        try {
            setLoading(true);

            // Fetch students and wallets in parallel
            const [studentsData, walletsData] = await Promise.all([
                studentsAPI.getAllStudents(),
                getAllWallets().catch(err => {
                    console.warn('Could not fetch wallets:', err);
                    return { students: [] };
                })
            ]);

            console.log('Students:', studentsData);
            console.log('Wallets:', walletsData);

            setStudents(studentsData);
            setFilteredStudents(studentsData);

            // Create wallet lookup map
            const walletMap = {};
            let totalAmount = 0;

            // Handle response structure: {students: [...], totalStudents: X}
            console.log('💰 Raw Wallets Data:', walletsData);
            const walletsList = walletsData.students || (Array.isArray(walletsData) ? walletsData : []);
            console.log('💰 Wallets List:', walletsList);

            if (Array.isArray(walletsList)) {
                walletsList.forEach(walletStudent => {
                    // API returns studentId and balance
                    const studentId = walletStudent.studentId || walletStudent._id;
                    const balance = walletStudent.balance || 0;

                    console.log(`Student ID: ${studentId}, Balance: ${balance}`);

                    if (studentId) {
                        walletMap[studentId] = balance;
                        totalAmount += balance;
                    }
                });
            }

            console.log('✅ Final Wallet Map:', walletMap);
            console.log('✅ Total Amount:', totalAmount);

            setWallets(walletMap);

            // Calculate stats
            const totalStudents = studentsData.length;
            const activeStudents = studentsData.filter(s => s.isActive !== false).length;

            setStats({
                totalStudents,
                activeStudents,
                totalWalletAmount: totalAmount,
            });
        } catch (error) {
            console.error('Error fetching students:', error);
            alert('Failed to fetch students. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreditWallet = async (creditData) => {
        try {
            await creditWallet(selectedStudent._id, creditData.amount, creditData.reason);
            setIsModalOpen(false);
            setSelectedStudent(null);

            // Refresh data to show updated wallet balance
            await fetchStudents();

            alert(`Successfully credited ₹${creditData.amount} to ${selectedStudent.name}'s wallet!`);
        } catch (error) {
            console.error('Error crediting wallet:', error);
            alert('Failed to credit wallet. Please try again.');
        }
    };

    const openCreditModal = (student) => {
        if (!canCredit) {
            alert('Access Denied: Super Admin has restricted wallet credit/debit for your role.');
            return;
        }
        setSelectedStudent(student);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedStudent(null);
    };

    if (loading) {
        return (
            <div className="wallet-credit-page">
                <div className="flex items-center justify-center h-64">
                    <div className="text-lg text-gray-500">Loading students...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="wallet-credit-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Wallet Credit Transfer</h1>
                    <p className="page-description">Transfer amounts to student wallets with reasons</p>
                </div>
                <Button onClick={fetchStudents} variant="outline">
                    <RefreshCw className="w-4 h-4" />
                    Refresh
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-blue-500" />
                            <CardTitle>Total Students</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">{stats.totalStudents}</div>
                        <p className="stat-label">Registered students</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <WalletIcon className="w-5 h-5 text-green-500" />
                            <CardTitle>Active Students</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">{stats.activeStudents}</div>
                        <p className="stat-label">Can receive credits</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <WalletIcon className="w-5 h-5 text-yellow-500" />
                            <CardTitle>Total Wallet Balance</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">₹{stats.totalWalletAmount.toFixed(2)}</div>
                        <p className="stat-label">Across all students</p>
                    </CardContent>
                </Card>
            </div>

            {/* Search Bar */}
            <Card>
                <CardContent className="pt-6">
                    <div className="search-bar">
                        <Search className="w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search students by name, email, or grade..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Students Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Students List ({filteredStudents.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    {filteredStudents.length === 0 ? (
                        <div className="py-8 text-center text-gray-500">
                            {searchQuery ? 'No students found matching your search.' : 'No students available.'}
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>STUDENT</th>
                                        <th>EMAIL</th>
                                        <th>GRADE</th>
                                        <th>WALLET BALANCE</th>
                                        <th>STATUS</th>
                                        <th>ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStudents.map((student) => (
                                        <tr key={student._id}>
                                            <td>
                                                <div className="user-info">
                                                    <div className="user-avatar">
                                                        {student.name?.charAt(0)?.toUpperCase() || 'U'}
                                                    </div>
                                                    <div>
                                                        <div className="font-semibold">{student.name || 'Unknown'}</div>
                                                        <div className="text-xs text-gray-500">ID: {student._id?.slice(-6)}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="text-sm">{student.email || 'N/A'}</div>
                                            </td>
                                            <td>
                                                <Badge className="bg-blue-100 text-blue-700">
                                                    {student.grade || 'N/A'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-green-600">
                                                        ₹{wallets[student._id]?.toFixed(2) || '0.00'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <Badge className={student.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                                                    {student.isActive !== false ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Button
                                                    variant="default"
                                                    size="sm"
                                                    onClick={() => openCreditModal(student)}
                                                    disabled={student.isActive === false || !canCredit}
                                                    className="flex items-center gap-2"
                                                >
                                                    <Send className="w-4 h-4" />
                                                    Credit Wallet
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Credit Modal */}
            <CreditWalletModal
                isOpen={isModalOpen}
                onClose={closeModal}
                onSubmit={handleCreditWallet}
                student={selectedStudent}
            />
        </div>
    );
}
