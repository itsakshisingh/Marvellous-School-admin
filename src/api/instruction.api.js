import api from '@/lib/api';

/**
 * Get all instructions
 * @returns {Promise<Array>} List of all instructions
 */
export const getAllInstructions = async () => {
  const response = await api.get('/instructions/list');
  return response.data;
};

/**
 * Get instruction by ID
 * @param {string} id - Instruction ID
 * @returns {Promise<Object>} Instruction details
 */
export const getInstructionById = async (id) => {
  const response = await api.get(`/instructions/details/${id}`);
  return response.data;
};

/**
 * Create new instruction
 * @param {Object} instructionData - Instruction data
 * @returns {Promise<Object>} Created instruction
 */
export const createInstruction = async (instructionData) => {
  const response = await api.post('/instructions/add', instructionData);
  return response.data;
};

/**
 * Update instruction
 * @param {string} id - Instruction ID
 * @param {Object} instructionData - Updated instruction data
 * @returns {Promise<Object>} Updated instruction
 */
export const updateInstruction = async (id, instructionData) => {
  const response = await api.put(`/instructions/update/${id}`, instructionData);
  return response.data;
};

/**
 * Delete instruction
 * @param {string} id - Instruction ID
 * @returns {Promise<Object>} Success message
 */
export const deleteInstruction = async (id) => {
  const response = await api.delete(`/instructions/delete/${id}`);
  return response.data;
};

export default {
  getAllInstructions,
  getInstructionById,
  createInstruction,
  updateInstruction,
  deleteInstruction,
};
