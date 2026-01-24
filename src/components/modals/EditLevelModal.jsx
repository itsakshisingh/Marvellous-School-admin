import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Edit } from 'lucide-react';

export default function EditLevelModal({ open, level, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: '',
    order: 1,
    passPercentage: 50,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (level) {
      setFormData({
        name: level.name || '',
        order: level.order || 1,
        passPercentage: level.passPercentage || 50,
      });
    }
  }, [level]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (formData.order < 1) newErrors.order = 'Order must be at least 1';
    if (formData.passPercentage < 0 || formData.passPercentage > 100) {
      newErrors.passPercentage = 'Pass percentage must be between 0 and 100';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      onSave(formData);
      handleClose();
    }
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  if (!open || !level) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5" />
            Edit Level
          </DialogTitle>
          <DialogDescription>
            Update level details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Level Name *</label>
            <Input
              type="text"
              placeholder="e.g., Beginner, Intermediate, Advanced"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Order *</label>
              <Input
                type="number"
                min="1"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) })}
                className={errors.order ? 'border-red-500' : ''}
              />
              {errors.order && <p className="text-red-500 text-xs mt-1">{errors.order}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Pass Percentage *</label>
              <Input
                type="number"
                min="0"
                max="100"
                value={formData.passPercentage}
                onChange={(e) =>
                  setFormData({ ...formData, passPercentage: parseInt(e.target.value) })
                }
                className={errors.passPercentage ? 'border-red-500' : ''}
              />
              {errors.passPercentage && (
                <p className="text-red-500 text-xs mt-1">{errors.passPercentage}</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
