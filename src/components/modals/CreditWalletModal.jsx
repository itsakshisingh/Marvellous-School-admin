import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function CreditWalletModal({ isOpen, onClose, onSubmit, student }) {
    const [formData, setFormData] = useState({
        amount: '',
        reason: '',
    });

    useEffect(() => {
        // Reset form when modal opens/closes
        if (!isOpen) {
            setFormData({
                amount: '',
                reason: '',
            });
        }
    }, [isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.amount || formData.amount <= 0) {
            alert('Please enter a valid amount');
            return;
        }

        if (!formData.reason.trim()) {
            alert('Please enter a reason for the credit');
            return;
        }

        onSubmit({
            amount: parseFloat(formData.amount),
            reason: formData.reason.trim(),
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    if (!student) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Credit Wallet - {student.name}</DialogTitle>
                </DialogHeader>

                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                    <div className="text-sm text-gray-700">
                        <p><strong>Student:</strong> {student.name}</p>
                        <p><strong>Email:</strong> {student.email}</p>
                        <p><strong>Grade:</strong> {student.grade || 'N/A'}</p>
                        <p className="text-xs text-gray-500 mt-2">ID: {student._id}</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="form-group">
                        <label htmlFor="amount" className="form-label">
                            Amount (₹) <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            id="amount"
                            name="amount"
                            value={formData.amount}
                            onChange={handleChange}
                            placeholder="99"
                            className="form-input"
                            min="1"
                            step="0.01"
                            required
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Enter the amount to credit to the student's wallet
                        </p>
                    </div>

                    <div className="form-group">
                        <label htmlFor="reason" className="form-label">
                            Reason <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="reason"
                            name="reason"
                            value={formData.reason}
                            onChange={handleChange}
                            placeholder="e.g., Exam Rank 1 Reward"
                            className="form-input"
                            rows={3}
                            required
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Provide a clear reason for this credit transaction
                        </p>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit">
                            Credit ₹{formData.amount || '0'} to Wallet
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
