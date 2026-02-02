import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function AddEnrollmentPlanModal({ isOpen, onClose, onSubmit, editingPlan }) {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        duration: '',
        durationType: 'months',
        isActive: true,
    });

    useEffect(() => {
        if (editingPlan) {
            setFormData({
                title: editingPlan.title || '',
                description: editingPlan.description || '',
                price: editingPlan.price || '',
                duration: editingPlan.duration || '',
                durationType: editingPlan.durationType || 'months',
                isActive: editingPlan.isActive !== false,
            });
        } else {
            setFormData({
                title: '',
                description: '',
                price: '',
                duration: '',
                durationType: 'months',
                isActive: true,
            });
        }
    }, [editingPlan, isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            alert('Please enter a plan title');
            return;
        }

        if (!formData.price || formData.price <= 0) {
            alert('Please enter a valid price');
            return;
        }

        onSubmit({
            ...formData,
            price: parseFloat(formData.price),
            duration: formData.duration ? parseInt(formData.duration) : undefined,
        });
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>
                        {editingPlan ? 'Edit Enrollment Plan' : 'Add New Enrollment Plan'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="form-group">
                        <label htmlFor="title" className="form-label">
                            Plan Title <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="title"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="e.g., Premium Enrollment"
                            className="form-input"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="description" className="form-label">
                            Description
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Access to all premium features"
                            className="form-input"
                            rows={3}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="price" className="form-label">
                            Price (₹) <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            id="price"
                            name="price"
                            value={formData.price}
                            onChange={handleChange}
                            placeholder="999"
                            className="form-input"
                            min="0"
                            step="0.01"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="form-group">
                            <label htmlFor="duration" className="form-label">
                                Duration
                            </label>
                            <input
                                type="number"
                                id="duration"
                                name="duration"
                                value={formData.duration}
                                onChange={handleChange}
                                placeholder="12"
                                className="form-input"
                                min="1"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="durationType" className="form-label">
                                Duration Type
                            </label>
                            <select
                                id="durationType"
                                name="durationType"
                                value={formData.durationType}
                                onChange={handleChange}
                                className="form-input"
                            >
                                <option value="days">Days</option>
                                <option value="weeks">Weeks</option>
                                <option value="months">Months</option>
                                <option value="years">Years</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                name="isActive"
                                checked={formData.isActive}
                                onChange={handleChange}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                            />
                            <span className="form-label mb-0">Active Plan</span>
                        </label>
                        <p className="text-xs text-gray-500 mt-1">
                            Only active plans will be visible to students
                        </p>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit">
                            {editingPlan ? 'Update Plan' : 'Create Plan'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
