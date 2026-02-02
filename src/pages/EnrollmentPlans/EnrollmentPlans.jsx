import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, DollarSign, Package, RefreshCw, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import AddEnrollmentPlanModal from '@/components/modals/AddEnrollmentPlanModal';
import {
    getAllEnrollmentPlans,
    createEnrollmentPlan,
    updateEnrollmentPlan,
    deleteEnrollmentPlan,
} from '@/api/enrollmentPlans.api';
import './EnrollmentPlans.css';

export default function EnrollmentPlans() {
    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [stats, setStats] = useState({
        totalPlans: 0,
        averagePrice: 0,
        mostExpensive: 0,
        cheapest: 0,
    });

    useEffect(() => {
        fetchEnrollmentPlans();
    }, []);

    const fetchEnrollmentPlans = async () => {
        try {
            setLoading(true);
            const data = await getAllEnrollmentPlans();
            console.log('Enrollment plans:', data);

            // Handle both array and object with plans property
            const plansArray = Array.isArray(data) ? data : (data.plans || []);
            setPlans(plansArray);
            calculateStats(plansArray);
        } catch (error) {
            console.error('Error fetching enrollment plans:', error);
            alert('Failed to fetch enrollment plans. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (plansData) => {
        if (!plansData || plansData.length === 0) {
            setStats({
                totalPlans: 0,
                averagePrice: 0,
                mostExpensive: 0,
                cheapest: 0,
            });
            return;
        }

        const prices = plansData.map(plan => plan.price || 0);
        const totalPlans = plansData.length;
        const averagePrice = prices.reduce((sum, price) => sum + price, 0) / totalPlans;
        const mostExpensive = Math.max(...prices);
        const cheapest = Math.min(...prices);

        setStats({
            totalPlans,
            averagePrice: averagePrice.toFixed(2),
            mostExpensive,
            cheapest,
        });
    };

    const handleAddPlan = async (planData) => {
        try {
            await createEnrollmentPlan(planData);
            setIsModalOpen(false);
            fetchEnrollmentPlans();
            alert('Enrollment plan created successfully!');
        } catch (error) {
            console.error('Error creating enrollment plan:', error);
            alert('Failed to create enrollment plan. Please try again.');
        }
    };

    const handleEditPlan = async (planData) => {
        try {
            await updateEnrollmentPlan(editingPlan._id, planData);
            setIsModalOpen(false);
            setEditingPlan(null);
            fetchEnrollmentPlans();
            alert('Enrollment plan updated successfully!');
        } catch (error) {
            console.error('Error updating enrollment plan:', error);
            alert('Failed to update enrollment plan. Please try again.');
        }
    };

    const handleDeletePlan = async (planId) => {
        if (!confirm('Are you sure you want to delete this enrollment plan?')) {
            return;
        }

        try {
            await deleteEnrollmentPlan(planId);
            fetchEnrollmentPlans();
            alert('Enrollment plan deleted successfully!');
        } catch (error) {
            console.error('Error deleting enrollment plan:', error);
            alert('Failed to delete enrollment plan. Please try again.');
        }
    };

    const openEditModal = (plan) => {
        setEditingPlan(plan);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingPlan(null);
    };

    const filteredPlans = plans.filter(plan =>
        plan.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        plan.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) {
        return (
            <div className="enrollment-plans-page">
                <div className="flex items-center justify-center h-64">
                    <div className="text-lg text-gray-500">Loading enrollment plans...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="enrollment-plans-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Enrollment Plans</h1>
                    <p className="page-description">Manage subscription and enrollment plans for students</p>
                </div>
                {/* <div className="flex gap-2">
                    <Button onClick={fetchEnrollmentPlans} variant="outline">
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                    </Button>
                    <Button onClick={() => setIsModalOpen(true)}>
                        <Plus className="w-4 h-4" />
                        Add Plan
                    </Button>
                </div> */}
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Package className="w-5 h-5 text-blue-500" />
                            <CardTitle>Total Plans</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">{stats.totalPlans}</div>
                        <p className="stat-label">Available enrollment plans</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-green-500" />
                            <CardTitle>Average Price</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">₹{stats.averagePrice}</div>
                        <p className="stat-label">Across all plans</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-purple-500" />
                            <CardTitle>Most Expensive</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">₹{stats.mostExpensive}</div>
                        <p className="stat-label">Premium plan</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-orange-500" />
                            <CardTitle>Most Affordable</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="stat-value">₹{stats.cheapest}</div>
                        <p className="stat-label">Basic plan</p>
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
                            placeholder="Search plans by title or description..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Plans Table */}
            <Card>
                <CardHeader>
                    <CardTitle>All Enrollment Plans ({filteredPlans.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    {filteredPlans.length === 0 ? (
                        <div className="py-8 text-center text-gray-500">
                            {searchQuery ? 'No plans found matching your search.' : 'No enrollment plans available. Create one to get started!'}
                        </div>
                    ) : (
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>TITLE</th>
                                        <th>DESCRIPTION</th>
                                        <th>PRICE</th>
                                        <th>DURATION</th>
                                        <th>STATUS</th>
                                        <th>ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPlans.map((plan) => (
                                        <tr key={plan._id}>
                                            <td>
                                                <div className="font-semibold">{plan.title}</div>
                                            </td>
                                            <td>
                                                <div className="max-w-md text-sm text-gray-600">
                                                    {plan.description}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="flex items-center gap-1">
                                                    <DollarSign className="w-4 h-4 text-green-500" />
                                                    <span className="font-bold text-green-600">₹{plan.price}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <Badge className="bg-blue-100 text-blue-700">
                                                    {plan.duration || 'N/A'} {plan.durationType || ''}
                                                </Badge>
                                            </td>
                                            <td>
                                                <Badge className={plan.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                                                    {plan.isActive !== false ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="action-buttons">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => openEditModal(plan)}
                                                        title="Edit plan"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeletePlan(plan._id)}
                                                        title="Delete plan"
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Add/Edit Modal */}
            <AddEnrollmentPlanModal
                isOpen={isModalOpen}
                onClose={closeModal}
                onSubmit={editingPlan ? handleEditPlan : handleAddPlan}
                editingPlan={editingPlan}
            />
        </div>
    );
}
