import api from '@/lib/api';

export const rolePermissionAPI = {
  // 1. Get all roles with their assigned permissions
  getAllRolePermissions: async () => {
    try {
      const res = await api.get('/roles-permissions');
      return res.data.roles || [];
    } catch (err) {
      console.error('getAllRolePermissions error:', err);
      return [];
    }
  },

  // 2. Get specific role
  getRolePermission: async (role) => {
    try {
      const res = await api.get(`/roles-permissions/${role}`);
      return res.data.rolePermission;
    } catch (err) {
      console.error('getRolePermission error:', err);
      return null;
    }
  },

  // 3. Update permissions for a role (Super Admin only)
  updateRolePermissions: async (role, payload) => {
    const res = await api.put(`/roles-permissions/${role}`, payload);
    return res.data;
  },

  // 4. Reset role permissions to system defaults
  resetRolePermissions: async (role) => {
    const res = await api.post(`/roles-permissions/reset/${role}`);
    return res.data;
  },
};

export default rolePermissionAPI;

